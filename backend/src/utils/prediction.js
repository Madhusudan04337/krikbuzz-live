const BUCKETS = ["0-5", "6-10", "11+"];

function isValidBucket(bucket) {
    return BUCKETS.includes(bucket);
}

function getRunsBucket(runs) {
    if (!Number.isSafeInteger(runs) || runs < 0) {
        throw new Error("Invalid runs");
    }

    if (runs <= 5) {
        return "0-5";
    }

    if (runs <= 10) {
        return "6-10";
    }

    return "11+";
}

function calculatePredictionPoints(predictedBucket, actualBucket) {
    if (
        !isValidBucket(predictedBucket) ||
        !isValidBucket(actualBucket)
    ) {
        throw new Error("Invalid prediction bucket");
    }

    const predictedIndex = BUCKETS.indexOf(predictedBucket);
    const actualIndex = BUCKETS.indexOf(actualBucket);

    const difference = Math.abs(
        predictedIndex - actualIndex
    );

    if (difference === 0) {
        return 10;
    }

    if (difference === 1) {
        return 3;
    }

    return 0;
}

module.exports = {
    BUCKETS,
    isValidBucket,
    getRunsBucket,
    calculatePredictionPoints
};