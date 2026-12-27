const {
    generateContent
} = require("../../config/ai");

const {
    validateCommentary
} = require("../../utils/commentary.validator");

const SYSTEM_INSTRUCTION = `
You are a cricket commentator.

Generate one short commentary sentence
using only the supplied delivery facts.

STRICT RULES:
- Never invent player names.
- Never invent individual player scores.
- Never mention a duck.
- Never invent dismissal types.
- Never invent shot types or ball trajectories.
- Never invent field positions.
- Never invent crowd reactions.
- Do not infer information that is missing.
- Use the supplied over number directly.
- Distinguish batter runs from extras.
- Maximum 20 words.
- Return only the commentary sentence.

Examples:

Dot ball:
"No runs added from this delivery."

Four:
"Four runs added to India's total."

Six:
"Six runs for India!"

Wicket:
"India loses a wicket."

Wide:
"A wide adds one extra run."

No-ball:
"A no-ball adds one extra run."
`;

function buildDeliveryFacts(event) {
    return {
        battingTeam: event.battingTeam,
        innings: event.innings,
        overNumber: event.over_number + 1,
        ballNumber: event.ball_number,
        batterRuns: event.batter_runs,
        extraRuns: event.extra_runs,
        extraType: event.extra_type,
        isWicket: event.is_wicket,
        isLegal: event.is_legal
    };
}

async function generateCommentary(event) {
    const delivery = buildDeliveryFacts(event);

    const commentary = await generateContent(
        JSON.stringify(delivery),
        {
            systemInstruction: SYSTEM_INSTRUCTION,
            feature: "commentary"
        }
    );

    const result = commentary
        .replace(/\s+/g, " ")
        .trim();

    if (!validateCommentary(result, delivery)) {
        throw new Error(
            "AI commentary failed factual validation"
        );
    }

    return result;
}


const BATCH_SYSTEM_INSTRUCTION = `
You are a professional cricket commentator.

You will receive an array of cricket deliveries.

Generate exactly one commentary sentence
for every supplied delivery.

STRICT RULES:
- Use only supplied delivery facts.
- Preserve each delivery's seq exactly.
- Never invent player names or player scores.
- Never invent dismissal types.
- Never invent shot types or trajectories.
- Never invent field positions or crowd reactions.
- Use the supplied over number directly.
- Distinguish batter runs from extras.
- Maximum 20 words per commentary.
- Do not omit or duplicate deliveries.

Return only a JSON object in this format:

{
    "commentaries": [
        {
            "seq": 101,
            "commentary": "Six runs for India!"
        },
        {
            "seq": 102,
            "commentary": "No runs added."
        }
    ]
}
`;

async function generateBatchCommentary(
    events,
    { shouldContinue } = {}
) {
    if (
        !Array.isArray(events) ||
        events.length === 0
    ) {
        throw new Error("Invalid commentary batch");
    }

    const deliveries = events.map(event => ({
        seq: event.seq,
        ...buildDeliveryFacts(event)
    }));

    const response = await generateContent(
        JSON.stringify(deliveries),
        {
            systemInstruction:
                BATCH_SYSTEM_INSTRUCTION,
            json: true,
            feature: "commentary",
            shouldContinue
        }
    );

    const result = JSON.parse(response);

    if (!Array.isArray(result.commentaries)) {
        throw new Error("Invalid batch response");
    }

    const expectedSeqs = new Set(
        events.map(event => event.seq)
    );

    const receivedSeqs = new Set();

    const deliveryMap = new Map(
        deliveries.map(delivery => [
            delivery.seq,
            delivery
        ])
    );

    const commentaries = result.commentaries.map(
        item => {
            if (
                !expectedSeqs.has(item.seq) ||
                receivedSeqs.has(item.seq) ||
                typeof item.commentary !== "string"
            ) {
                throw new Error(
                    "Invalid commentary entry"
                );
            }

            const commentary = item.commentary
                .replace(/\s+/g, " ")
                .trim();

            receivedSeqs.add(item.seq);

            const facts = deliveryMap.get(item.seq);

            if (!validateCommentary(commentary, facts)) {
                console.warn(
                    `[AI Commentary Rejected] Seq ${item.seq}`
                );

                return null;
            }

            return {
                seq: item.seq,
                commentary
            };
        }
    );

    if (receivedSeqs.size !== expectedSeqs.size) {
        throw new Error(
            "Missing commentary deliveries"
        );
    }

    return commentaries.filter(
        item => item !== null
    );
}

module.exports = {
    generateCommentary,
    buildDeliveryFacts,
    generateBatchCommentary
};