const {
    classifyQuestion
} = require("./ai/ask.intent.service");

const {
    getMatchFacts,
    getLastBall,
    getLastCompletedOver
} = require("../repositories/ask.repository");

const {
    ASK_INTENTS
} = require("../utils/ask.intents");

const {
    formatAnswer
} = require("../utils/ask.answers");

const {
    findMatchById
} = require("../repositories/match.repository");

class AskError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

async function askMatch(matchId, question) {
    const match = await findMatchById(matchId);

    if (!match) {
        throw new AskError(
            "Match not found",
            404
        );
    }

    let intent;

    try {
        intent = await classifyQuestion(question);
    } catch (error) {
        console.error(
            "Ask intent classification failed:",
            error.message
        );

        throw new AskError(
            "Ask the Match is temporarily unavailable. Please try again.",
            503
        );
    }

    const facts = await getMatchFacts(matchId);

    if (!facts) {
        throw new AskError(
            "Match statistics are not available",
            404
        );
    }

    const details = {};

    if (intent === ASK_INTENTS.LAST_BALL) {
        details.lastBall = await getLastBall(
            facts.innings_id,
            facts.last_seq
        );
    }

    if (intent === ASK_INTENTS.LAST_OVER) {
        details.lastOver =
            await getLastCompletedOver(
                facts.innings_id,
                facts.last_seq
            );
    }

    const answer = formatAnswer(
        intent,
        facts,
        details
    );

    return answer;
}

module.exports = {
    askMatch,
    AskError
};