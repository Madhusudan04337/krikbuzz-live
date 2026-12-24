const {
    askMatch,
    AskError
} = require("../services/ask.service");

async function askQuestion(req, res) {
    const { question } = req.body ?? {};

    if (
        typeof question !== "string" ||
        question.trim().length === 0 ||
        question.trim().length > 500
    ) {
        return res.status(400).json({
            error:
                "Question must contain 1 to 500 characters"
        });
    }

    try {
        const answer = await askMatch(
            req.params.id,
            question.trim()
        );

        return res.status(200).json({
            answer
        });
    } catch (error) {
        if (error instanceof AskError) {
            return res
                .status(error.statusCode)
                .json({
                    error: error.message
                });
        }

        console.error(
            "Ask the Match error:",
            error.message
        );

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

module.exports = {
    askQuestion
};