const {
    submitPrediction,
    PredictionError
} = require("../services/prediction.service");

const {
    isValidBucket
} = require("../utils/prediction");

const {
    MAX_OVERS
} = require("../simulator/scoring");

async function createPrediction(req, res) {
    try {
        const { innings, over, bucket } = req.body || {};

        if (!Number.isSafeInteger(innings) || innings < 1) {
            return res.status(400).json({
                error: "Invalid innings number"
            });
        }

        if (
            !Number.isInteger(over) ||
            over < 0 ||
            over >= MAX_OVERS
        ) {
            return res.status(400).json({
                error: "Invalid over number"
            });
        }

        if (!isValidBucket(bucket)) {
            return res.status(400).json({
                error: "Bucket must be 0-5, 6-10 or 11+"
            });
        }

        const prediction = await submitPrediction(
            req.params.id,
            req.user.id,
            innings,
            over,
            bucket
        );

        return res.status(201).json({
            prediction
        });

    } catch (error) {
        if (error instanceof PredictionError) {
            return res.status(error.statusCode).json({
                error: error.message
            });
        }

        console.error(
            "Prediction submission error:",
            error.message
        );

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

module.exports = {
    createPrediction
};