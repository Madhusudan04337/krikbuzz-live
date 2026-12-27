const { test } = require("node:test");
const assert = require("node:assert/strict");

process.env.AI_MAX_REQUESTS_PER_DAY = "400";
process.env.AI_COMMENTARY_MAX_REQUESTS_PER_DAY = "250";

const { reserveDailyAIRequest } = require("../src/utils/aiDailyBudget");

test("Reserves a commentary attempt with both daily caps", async () => {
    const accepted = await reserveDailyAIRequest("commentary", async (sql, params) => {
        assert.match(sql, /America\/Los_Angeles/);
        assert.match(sql, /ON CONFLICT \(usage_date\) DO UPDATE/);
        assert.match(sql, /total_requests < \$2/);
        assert.match(sql, /commentary_requests < \$3/);
        assert.deepEqual(params, [1, 400, 250]);
        return { rowCount: 1 };
    });
    assert.equal(accepted, true);
});

test("Interactive reservations do not consume the commentary budget", async () => {
    const accepted = await reserveDailyAIRequest("interactive", async (_sql, params) => {
        assert.deepEqual(params, [0, 400, 250]);
        return { rowCount: 1 };
    });
    assert.equal(accepted, true);
});

test("No returned row means the daily cap refused the request", async () => {
    assert.equal(await reserveDailyAIRequest("commentary", async () => ({
        rowCount: 0
    })), false);
});

test("Database failure is not treated as permission to invoke Gemini", async () => {
    await assert.rejects(reserveDailyAIRequest("interactive", async () => {
        throw new Error("Database unavailable");
    }), /Database unavailable/);
});
