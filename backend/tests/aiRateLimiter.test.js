const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let limiter;

beforeEach(() => {
    process.env.AI_MAX_REQUESTS_PER_MINUTE = "14";
    process.env.AI_COMMENTARY_MAX_REQUESTS_PER_MINUTE = "8";
    process.env.AI_QUOTA_COOLDOWN_MS = "60000";

    const modulePath = require.resolve(
        "../src/utils/aiRateLimiter"
    );

    delete require.cache[modulePath];

    limiter = require(modulePath);
});

test("Allows an initial AI request", () => {
    assert.equal(
        limiter.acquireAIRequest(),
        true
    );
});

test("Enforces commentary request limit", () => {
    for (let i = 0; i < 8; i++) {
        assert.equal(
            limiter.acquireAIRequest("commentary"),
            true
        );
    }

    assert.equal(
        limiter.acquireAIRequest("commentary"),
        false
    );
});

test("Preserves capacity for interactive requests", () => {
    for (let i = 0; i < 8; i++) {
        limiter.acquireAIRequest("commentary");
    }

    for (let i = 0; i < 6; i++) {
        assert.equal(
            limiter.acquireAIRequest("interactive"),
            true
        );
    }

    assert.equal(
        limiter.acquireAIRequest("interactive"),
        false
    );
});

test("Enforces global request limit", () => {
    for (let i = 0; i < 14; i++) {
        assert.equal(
            limiter.acquireAIRequest(),
            true
        );
    }

    assert.equal(
        limiter.acquireAIRequest(),
        false
    );

    assert.equal(
        limiter.acquireAIRequest("commentary"),
        false
    );
});

test("Blocks requests during cooldown", () => {
    limiter.activateCooldown();

    assert.equal(
        limiter.acquireAIRequest("interactive"),
        false
    );

    assert.equal(
        limiter.acquireAIRequest("commentary"),
        false
    );

    assert.ok(
        limiter.getAIUsage().cooldownRemainingMs > 0
    );
});

test("Reports correct AI usage", () => {
    limiter.acquireAIRequest("commentary");
    limiter.acquireAIRequest("commentary");
    limiter.acquireAIRequest("interactive");

    const usage = limiter.getAIUsage();

    assert.equal(usage.totalRequests, 3);
    assert.equal(usage.commentaryRequests, 2);
    assert.equal(usage.maxRequests, 14);
    assert.equal(usage.maxCommentaryRequests, 8);
});

test("Restores request capacity after window expires", t => {
    t.mock.method(Date, "now", () => 100000);

    for (let i = 0; i < 14; i++) {
        limiter.acquireAIRequest();
    }

    assert.equal(
        limiter.acquireAIRequest(),
        false
    );

    Date.now.mock.mockImplementation(
        () => 160001
    );

    assert.equal(
        limiter.acquireAIRequest(),
        true
    );

    assert.equal(
        limiter.getAIUsage().totalRequests,
        1
    );
});

test("Allows requests after cooldown expires", t => {
    t.mock.method(Date, "now", () => 100000);

    limiter.activateCooldown(5000);

    assert.equal(
        limiter.acquireAIRequest(),
        false
    );

    Date.now.mock.mockImplementation(
        () => 105001
    );

    assert.equal(
        limiter.acquireAIRequest(),
        true
    );
});