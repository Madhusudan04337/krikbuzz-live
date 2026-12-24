const test = require("node:test");
const assert = require("node:assert/strict");

const {
    TaskQueue
} = require("../src/utils/taskQueue");

async function waitForIdle(queue) {
    const deadline = Date.now() + 3000;

    while (Date.now() < deadline) {
        const stats = queue.getStats();

        if (stats.active === 0 && stats.pending === 0) {
            return;
        }

        await new Promise(
            resolve => setTimeout(resolve, 10)
        );
    }

    throw new Error("Queue did not become idle");
}

test("Executes queued tasks", async () => {
    const queue = new TaskQueue();

    let executed = false;

    queue.enqueue(async () => {
        executed = true;
    });

    await waitForIdle(queue);

    assert.equal(executed, true);
});

test("Respects concurrency limit", async () => {
    const queue = new TaskQueue({
        concurrency: 2
    });

    let active = 0;
    let maxActive = 0;

    for (let i = 0; i < 6; i++) {
        queue.enqueue(async () => {
            active++;

            maxActive = Math.max(
                maxActive,
                active
            );

            await new Promise(
                resolve => setTimeout(resolve, 30)
            );

            active--;
        });
    }

    await waitForIdle(queue);

    assert.equal(maxActive, 2);
});

test("Processes tasks in FIFO order", async () => {
    const queue = new TaskQueue({
        concurrency: 1
    });

    const results = [];

    for (let i = 1; i <= 5; i++) {
        queue.enqueue(async () => {
            results.push(i);
        });
    }

    await waitForIdle(queue);

    assert.deepEqual(
        results,
        [1, 2, 3, 4, 5]
    );
});

test("Rejects tasks when queue is full", async () => {
    const queue = new TaskQueue({
        concurrency: 1,
        maxPending: 2
    });

    const task = async () => {};

    assert.equal(queue.enqueue(task), true);
    assert.equal(queue.enqueue(task), true);
    assert.equal(queue.enqueue(task), true);
    assert.equal(queue.enqueue(task), false);

    await waitForIdle(queue);
});

test("Continues processing after task failure", async () => {
    const queue = new TaskQueue({
        concurrency: 1
    });

    let executed = false;

    queue.enqueue(async () => {
        throw new Error("Intentional test failure");
    });

    queue.enqueue(async () => {
        executed = true;
    });

    await waitForIdle(queue);

    assert.equal(executed, true);
});

test("Rejects invalid queue configuration", () => {
    assert.throws(() => {
        new TaskQueue({
            concurrency: 0
        });
    });
});