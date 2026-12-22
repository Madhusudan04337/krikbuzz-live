const test = require("node:test");
const assert = require("node:assert/strict");

const {
    generateBall
} = require("../src/simulator/ball.generator");

test("Generates a dot ball", () => {
    const ball = generateBall(() => 0.10);

    assert.equal(ball.batter_runs, 0);
    assert.equal(ball.is_legal, true);
});

test("Generates a boundary", () => {
    const ball = generateBall(() => 0.80);

    assert.equal(ball.batter_runs, 4);
    assert.equal(ball.is_legal, true);
});

test("Generates a wicket", () => {
    const ball = generateBall(() => 0.92);

    assert.equal(ball.is_wicket, true);
    assert.equal(ball.is_legal, true);
});

test("Generates a wide", () => {
    const ball = generateBall(() => 0.96);

    assert.equal(ball.extra_type, "wide");
    assert.equal(ball.extra_runs, 1);
    assert.equal(ball.is_legal, false);
});

test("Generates a no-ball", () => {
    const ball = generateBall(() => 0.99);

    assert.equal(ball.extra_type, "no_ball");
    assert.equal(ball.extra_runs, 1);
    assert.equal(ball.is_legal, false);
});

test("Generated deliveries follow basic rules", () => {
    for (let i = 0; i < 1000; i++) {
        const ball = generateBall();

        assert.ok(ball.batter_runs >= 0);
        assert.ok(ball.extra_runs >= 0);

        if (!ball.is_legal) {
            assert.equal(ball.extra_runs, 1);
            assert.equal(ball.is_wicket, false);
        }
    }
});