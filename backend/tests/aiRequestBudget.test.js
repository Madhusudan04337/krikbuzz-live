const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

process.env.GEMINI_API_KEY = "test-only-key";
process.env.AI_MAX_REQUESTS_PER_MINUTE = "14";
process.env.AI_COMMENTARY_MAX_REQUESTS_PER_MINUTE = "8";

let reservations;
let allowed;
let afterReserve;
let providerCalls;
let generateContent;
let reserveError;
let responses;

beforeEach(t => {
    reservations = 0;
    allowed = true;
    afterReserve = () => {};
    providerCalls = 0;
    reserveError = null;
    responses = [];
    const budgetPath = require.resolve("../src/utils/aiDailyBudget");
    const previous = require.cache[budgetPath];
    require.cache[budgetPath] = {
        id: budgetPath,
        filename: budgetPath,
        loaded: true,
        exports: {
            reserveDailyAIRequest: async () => {
                reservations++;
                if (reserveError) throw reserveError;
                afterReserve();
                return allowed;
            }
        }
    };
    t.after(() => {
        if (previous) require.cache[budgetPath] = previous;
        else delete require.cache[budgetPath];
    });

    delete require.cache[require.resolve("../src/config/ai")];
    delete require.cache[require.resolve("../src/utils/aiRateLimiter")];
    ({ generateContent } = require("../src/config/ai"));
    t.mock.method(globalThis, "fetch", async () => {
        providerCalls++;
        const status = responses.shift() ?? 200;
        return new Response(JSON.stringify(
            status === 200
                ? { candidates: [{ content: { parts: [{ text: "Test response" }] } }] }
                : { error: { message: "Temporary error" } }
        ), { status });
    });
});

test("No provider request or quota reservation if commentary is no longer needed", async () => {
    await assert.rejects(generateContent("test", {
        feature: "commentary",
        shouldContinue: () => false
    }), /no longer needed/);
    assert.equal(reservations, 0);
    assert.equal(providerCalls, 0);
});

test("Daily cap blocks a provider request", async () => {
    allowed = false;
    await assert.rejects(generateContent("test"), /Daily AI request budget exhausted/);
    assert.equal(reservations, 1);
    assert.equal(providerCalls, 0);
});

test("Ledger failure blocks a provider request", async () => {
    reserveError = new Error("Database unavailable");
    await assert.rejects(generateContent("test"), /Database unavailable/);
    assert.equal(providerCalls, 0);
});

test("A viewer leaving during reservation prevents the provider call", async () => {
    let watching = true;
    afterReserve = () => { watching = false; };
    await assert.rejects(generateContent("test", {
        feature: "commentary",
        shouldContinue: () => watching
    }), /no longer needed/);
    assert.equal(reservations, 1);
    assert.equal(providerCalls, 0);
});

test("Successful provider request is counted", async () => {
    assert.equal(await generateContent("test"), "Test response");
    assert.equal(reservations, 1);
    assert.equal(providerCalls, 1);
});

test("Each provider retry consumes a separate daily reservation", async () => {
    responses = [500, 200];
    assert.equal(await generateContent("test"), "Test response");
    assert.equal(reservations, 2);
    assert.equal(providerCalls, 2);
});
