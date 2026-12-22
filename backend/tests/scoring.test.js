const test = require("node:test");
const assert = require("node:assert/strict");

const {
    calculateOvers,
    calculateRunRate,
    calculateScoreboard,
    isInningsComplete
} = require("../src/simulator/scoring");

test("Calculates overs correctly", () => {
    assert.equal(calculateOvers(0), "0.0");
    assert.equal(calculateOvers(5), "0.5");
    assert.equal(calculateOvers(6), "1.0");
    assert.equal(calculateOvers(17), "2.5");
    assert.equal(calculateOvers(120), "20.0");
});

test("Calculates run rate correctly", () => {
    assert.equal(calculateRunRate(0, 0), 0);
    assert.equal(calculateRunRate(30, 18), 10);
    assert.equal(calculateRunRate(25, 17), 8.82);
});

test("Calculates an empty scoreboard", () => {
    assert.deepEqual(calculateScoreboard([]), {
        runs: 0,
        wickets: 0,
        extras: 0,
        legalBalls: 0,
        overs: "0.0",
        runRate: 0
    });
});

test("Handles runs, extras and wickets", () => {
    const balls = [
        {
            batter_runs: 4,
            extra_runs: 0,
            is_legal: true,
            is_wicket: false
        },
        {
            batter_runs: 0,
            extra_runs: 1,
            is_legal: false,
            is_wicket: false
        },
        {
            batter_runs: 6,
            extra_runs: 1,
            is_legal: false,
            is_wicket: false
        },
        {
            batter_runs: 0,
            extra_runs: 0,
            is_legal: true,
            is_wicket: true
        }
    ];

    assert.deepEqual(calculateScoreboard(balls), {
        runs: 12,
        wickets: 1,
        extras: 2,
        legalBalls: 2,
        overs: "0.2",
        runRate: 36
    });
});

test("Completes innings after 20 overs", () => {
    assert.equal(
        isInningsComplete({
            wickets: 5,
            legalBalls: 120
        }),
        true
    );
});

test("Completes innings after 10 wickets", () => {
    assert.equal(
        isInningsComplete({
            wickets: 10,
            legalBalls: 80
        }),
        true
    );
});

test("Completes innings when target is reached", () => {
    assert.equal(
        isInningsComplete({
            runs: 151,
            wickets: 4,
            legalBalls: 90
        }, 151),
        true
    );
});

test("Continues an incomplete innings", () => {
    assert.equal(
        isInningsComplete({
            runs: 50,
            wickets: 2,
            legalBalls: 40
        }),
        false
    );
});