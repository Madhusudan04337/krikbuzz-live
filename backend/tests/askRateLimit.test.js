const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    askRateLimit
} = require("../src/middleware/askRateLimit.middleware");

function simulateRequest(userId) {
    const result = {
        status: 200,
        headers: {},
        body: null,
        allowed: false
    };

    const req = {
        user: userId ? { id: userId } : undefined
    };

    const res = {
        status(code) {
            result.status = code;
            return this;
        },

        json(body) {
            result.body = body;
            return this;
        },

        setHeader(name, value) {
            result.headers[name] = value;
        }
    };

    askRateLimit(req, res, () => {
        result.allowed = true;
    });

    return result;
}

test("Allows the first question", () => {
    const result = simulateRequest("user-1");

    assert.equal(result.allowed, true);
});

test("Allows three questions within the window", () => {
    for (let i = 0; i < 3; i++) {
        const result = simulateRequest("user-2");

        assert.equal(result.allowed, true);
    }
});

test("Rejects the fourth question", () => {
    for (let i = 0; i < 3; i++) {
        simulateRequest("user-3");
    }

    const result = simulateRequest("user-3");

    assert.equal(result.status, 429);
    assert.equal(result.allowed, false);
});

test("Returns retry information", () => {
    for (let i = 0; i < 3; i++) {
        simulateRequest("user-4");
    }

    const result = simulateRequest("user-4");

    assert.equal(result.status, 429);

    assert.ok(result.body.retryAfter > 0);

    assert.equal(
        result.headers["Retry-After"],
        String(result.body.retryAfter)
    );
});

test("Maintains independent limits for users", () => {
    for (let i = 0; i < 3; i++) {
        simulateRequest("user-5");
    }

    assert.equal(
        simulateRequest("user-5").status,
        429
    );

    assert.equal(
        simulateRequest("user-6").allowed,
        true
    );
});

test("Rejects unauthenticated requests", () => {
    const result = simulateRequest(null);

    assert.equal(result.status, 401);
    assert.equal(result.allowed, false);
});

test("Restores capacity after window expires", (t) => {
    t.mock.method(Date, "now", () => 100_000);

    for (let i = 0; i < 3; i++) {
        simulateRequest("user-7");
    }

    assert.equal(
        simulateRequest("user-7").status,
        429
    );

    Date.now.mock.mockImplementation(
        () => 160_001
    );

    assert.equal(
        simulateRequest("user-7").allowed,
        true
    );
});

test("Correctly handles sliding window expiry", (t) => {
    t.mock.method(Date, "now", () => 200_000);

    simulateRequest("user-8");

    Date.now.mock.mockImplementation(
        () => 210_000
    );

    simulateRequest("user-8");

    Date.now.mock.mockImplementation(
        () => 220_000
    );

    simulateRequest("user-8");

    assert.equal(
        simulateRequest("user-8").status,
        429
    );

    Date.now.mock.mockImplementation(
        () => 260_001
    );

    assert.equal(
        simulateRequest("user-8").allowed,
        true
    );

    assert.equal(
        simulateRequest("user-8").status,
        429
    );
});