const { test, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.AI_COMMENTARY_ENABLED = "true";
process.env.AI_COMMENTARY_REQUIRE_VIEWERS = "true";
process.env.AI_COMMENTARY_BATCH_SIZE = "2";
process.env.AI_COMMENTARY_BATCH_WAIT_MS = "20";

let viewers = 0;
let calls = 0;

function stub(path, exports) {
    const filename = require.resolve(path);
    const previous = require.cache[filename];
    require.cache[filename] = { id: filename, filename, loaded: true, exports };
    after(() => {
        if (previous) require.cache[filename] = previous;
        else delete require.cache[filename];
    });
}

stub("../src/websocket/ws.hub", {
    getSubscriberCount: () => viewers,
    broadcastToMatch: () => {}
});

stub("../src/services/ai/commentary.service", {
    generateBatchCommentary: async (_events, { shouldContinue }) => {
        assert.equal(shouldContinue(), true);
        calls++;
        return [];
    }
});

// Stub persistence so no real database or provider requests occur.
// The processor's queue and timers are real.
const repoPath = "../src/repositories/commentary.repository";
stub(repoPath, { updateBallCommentary: async () => null });

const processor = require("../src/services/commentary.processor");
const settle = () => new Promise(resolve => setImmediate(resolve));

test("Idle match does not collect commentary work", () => {
    viewers = 0;
    assert.equal(processor.enqueueCommentary("demo", { seq: 1 }), false);
    assert.equal(processor.getCommentaryQueueStats().collectingDeliveries, 0);
    assert.equal(calls, 0);
});

test("Multiple viewers share the same commentary batch", async () => {
    viewers = 5;
    assert.equal(processor.enqueueCommentary("demo", { seq: 2 }), true);
    assert.equal(processor.enqueueCommentary("demo", { seq: 3 }), true);
    await settle();
    assert.equal(calls, 1);
});

test("A queued batch is skipped if viewers disconnect before it starts", async () => {
    viewers = 1;
    processor.enqueueCommentary("demo", { seq: 4 });
    processor.enqueueCommentary("demo", { seq: 5 });
    viewers = 0;
    await settle();
    assert.equal(calls, 1);
});

test("An incomplete batch expires without spending quota after disconnect", async () => {
    viewers = 1;
    processor.enqueueCommentary("demo", { seq: 6 });
    viewers = 0;
    await new Promise(resolve => setTimeout(resolve, 80));
    assert.equal(calls, 1);
    assert.equal(processor.getCommentaryQueueStats().collectingDeliveries, 0);
});

test("Commentary resumes when another viewer joins", async () => {
    viewers = 1;
    processor.enqueueCommentary("demo", { seq: 7 });
    processor.enqueueCommentary("demo", { seq: 8 });
    await settle();
    assert.equal(calls, 2);
});

after(async () => {
    await processor.stopCommentaryProcessor();
});
