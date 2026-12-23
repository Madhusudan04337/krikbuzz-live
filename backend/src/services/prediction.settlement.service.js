const {
    getOverRuns,
    findPendingPredictions,
    settlePrediction,
    settleUnplayedPredictions
} = require("../repositories/prediction.repository");

const {
    getRunsBucket,
    calculatePredictionPoints
} = require("../utils/prediction");

async function settleOverPredictions(
    client,
    inningsId,
    over
) {
    const totalRuns = await getOverRuns(
        client,
        inningsId,
        over
    );

    const actualBucket = getRunsBucket(totalRuns);

    const predictions = await findPendingPredictions(
        client,
        inningsId,
        over
    );

    let settledCount = 0;

    for (const prediction of predictions) {
        const points = calculatePredictionPoints(
            prediction.bucket,
            actualBucket
        );

        const settled = await settlePrediction(
            client,
            prediction.id,
            points
        );

        if (settled) {
            settledCount++;
        }
    }

    return {
        inningsId,
        over,
        totalRuns,
        actualBucket,
        settledCount
    };
}

async function settleRemainingPredictions(
    client,
    inningsId,
    lastPlayedOver
) {
    return settleUnplayedPredictions(
        client,
        inningsId,
        lastPlayedOver
    );
}

module.exports = {
    settleOverPredictions,
    settleRemainingPredictions
};