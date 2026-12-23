const test = require("node:test");
const assert = require("node:assert/strict");

const {
    isValidBucket,
    getRunsBucket,
    calculatePredictionPoints
} = require("../src/utils/prediction");

test("Valid prediction buckets", () => {
    assert.equal(isValidBucket("0-5"), true);
    assert.equal(isValidBucket("6-10"), true);
    assert.equal(isValidBucket("11+"), true);
});

test("Invalid prediction buckets", () => {
    assert.equal(isValidBucket("5-10"), false);
    assert.equal(isValidBucket(null), false);
    assert.equal(isValidBucket(""), false);
});

test("Runs bucket: 0-5", () => {
    assert.equal(getRunsBucket(0), "0-5");
    assert.equal(getRunsBucket(5), "0-5");
});

test("Runs bucket: 6-10", () => {
    assert.equal(getRunsBucket(6), "6-10");
    assert.equal(getRunsBucket(10), "6-10");
});

test("Runs bucket: 11+", () => {
    assert.equal(getRunsBucket(11), "11+");
    assert.equal(getRunsBucket(36), "11+");
});

test("Correct predictions earn 10 points", () => {
    assert.equal(calculatePredictionPoints("0-5", "0-5"), 10);
    assert.equal(calculatePredictionPoints("6-10", "6-10"), 10);
    assert.equal(calculatePredictionPoints("11+", "11+"), 10);
});

test("Adjacent predictions earn 3 points", () => {
    assert.equal(calculatePredictionPoints("0-5", "6-10"), 3);
    assert.equal(calculatePredictionPoints("6-10", "0-5"), 3);
    assert.equal(calculatePredictionPoints("6-10", "11+"), 3);
    assert.equal(calculatePredictionPoints("11+", "6-10"), 3);
});

test("Non-adjacent predictions earn 0 points", () => {
    assert.equal(calculatePredictionPoints("0-5", "11+"), 0);
    assert.equal(calculatePredictionPoints("11+", "0-5"), 0);
});

test("Invalid runs are rejected", () => {
    assert.throws(() => getRunsBucket(-1));
    assert.throws(() => getRunsBucket(2.5));
    assert.throws(() => getRunsBucket("10"));
});

test("Invalid prediction points inputs are rejected", () => {
    assert.throws(() =>
        calculatePredictionPoints("invalid", "0-5")
    );

    assert.throws(() =>
        calculatePredictionPoints("0-5", "invalid")
    );
});