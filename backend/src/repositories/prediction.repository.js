async function findCurrentInnings(client, matchId, inningsNumber) {
    const result = await client.query(
        `SELECT *
         FROM innings
         WHERE match_id = $1
         AND innings_number = $2`,
        [matchId, inningsNumber]
    );

    return result.rows[0];
}

async function getInningsDeliveryState(client, inningsId) {
    const result = await client.query(
        `SELECT
            COUNT(*) FILTER (WHERE is_legal) AS legal_balls,
            MAX(over_number) AS last_over
         FROM balls
         WHERE innings_id = $1`,
        [inningsId]
    );

    return {
        legalBalls: Number(result.rows[0].legal_balls),
        lastOver: result.rows[0].last_over
    };
}

async function createPrediction(
    client,
    userId,
    inningsId,
    over,
    bucket
) {
    const result = await client.query(
        `INSERT INTO predictions (
            user_id,
            innings_id,
            over_number,
            bucket
         )
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [userId, inningsId, over, bucket]
    );

    return result.rows[0];
}

async function getOverRuns(client, inningsId, over) {
    const result = await client.query(
        `SELECT COALESCE(
            SUM(batter_runs + extra_runs), 0
         ) AS total_runs
         FROM balls
         WHERE innings_id = $1
         AND over_number = $2`,
        [inningsId, over]
    );

    return Number(result.rows[0].total_runs);
}

async function findPendingPredictions(
    client,
    inningsId,
    over
) {
    const result = await client.query(
        `SELECT *
         FROM predictions
         WHERE innings_id = $1
         AND over_number = $2
         AND status = 'pending'
         FOR UPDATE`,
        [inningsId, over]
    );

    return result.rows;
}

async function settlePrediction(
    client,
    predictionId,
    points
) {
    const result = await client.query(
        `UPDATE predictions
         SET points = $1,
             status = 'settled'
         WHERE id = $2
         AND status = 'pending'
         RETURNING *`,
        [points, predictionId]
    );

    return result.rows[0];
}

async function settleUnplayedPredictions(
    client,
    inningsId,
    lastPlayedOver
) {
    const result = await client.query(
        `UPDATE predictions
         SET points = 0,
             status = 'settled'
         WHERE innings_id = $1
         AND over_number > $2
         AND status = 'pending'
         RETURNING id`,
        [inningsId, lastPlayedOver]
    );

    return result.rowCount;
}

module.exports = {
    findCurrentInnings,
    getInningsDeliveryState,
    createPrediction,
    getOverRuns,
    findPendingPredictions,
    settlePrediction,
    settleUnplayedPredictions
};