const pool = require("../config/db");

const {
    findCurrentInnings,
    getInningsDeliveryState,
    createPrediction
} = require("../repositories/prediction.repository");

const {
    BALLS_PER_OVER,
    MAX_OVERS
} = require("../simulator/scoring");

class PredictionError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

async function submitPrediction(
    matchId,
    userId,
    innings,
    over,
    bucket
) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const matchResult = await client.query(
            `SELECT *
             FROM matches
             WHERE id = $1
             FOR UPDATE`,
            [matchId]
        );

        const match = matchResult.rows[0];

        if (!match) {
            throw new PredictionError(
                "Match not found", 404
            );
        }

        if (match.status !== "live") {
            throw new PredictionError(
                "Match is not live", 409
            );
        }

        if (match.current_innings !== innings) {
            throw new PredictionError(
                "Predictions are allowed only for the current innings",
                409
            );
        }

        const currentInnings = await findCurrentInnings(
            client,
            matchId,
            innings
        );

        if (!currentInnings || currentInnings.status !== "live") {
            throw new PredictionError(
                "Innings is not active", 409
            );
        }

        const { legalBalls, lastOver } =
            await getInningsDeliveryState(
                client,
                currentInnings.id
            );

        const currentOver = Math.floor(
            legalBalls / BALLS_PER_OVER
        );

        const nextAvailableOver =
            lastOver === currentOver
                ? currentOver + 1
                : currentOver;

        if (nextAvailableOver >= MAX_OVERS) {
            throw new PredictionError(
                "No remaining overs available for prediction",
                409
            );
        }

        if (over !== nextAvailableOver) {
            throw new PredictionError(
                `Predictions are open only for over ${nextAvailableOver}`,
                409
            );
        }

        const prediction = await createPrediction(
            client,
            userId,
            currentInnings.id,
            over,
            bucket
        );

        await client.query("COMMIT");

        return {
            id: prediction.id,
            matchId,
            innings,
            over: prediction.over_number,
            bucket: prediction.bucket,
            points: prediction.points,
            status: prediction.status,
            createdAt: prediction.created_at
        };

    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23505") {
            throw new PredictionError(
                "You have already predicted this over",
                409
            );
        }

        throw error;

    } finally {
        client.release();
    }
}

module.exports = {
    submitPrediction,
    PredictionError
};