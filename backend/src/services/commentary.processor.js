const {
    TaskQueue
} = require("../utils/taskQueue");

const {
    generateBatchCommentary
} = require("./ai/commentary.service");

const {
    updateBallCommentary
} = require("../repositories/commentary.repository");

const {
    broadcastToMatch,
    getSubscriberCount
} = require("../websocket/ws.hub");

const BATCH_SIZE = Number(
    process.env.AI_COMMENTARY_BATCH_SIZE || 3
);

const AI_COMMENTARY_ENABLED =
    process.env.AI_COMMENTARY_ENABLED !== "false";


const REQUIRE_VIEWERS =
    process.env.AI_COMMENTARY_REQUIRE_VIEWERS !== "false";

const BATCH_WAIT_MS = Number(
    process.env.AI_COMMENTARY_BATCH_WAIT_MS || 9000
);

if (
    !Number.isSafeInteger(BATCH_SIZE) ||
    BATCH_SIZE < 1 ||
    BATCH_SIZE > 20 ||
    !Number.isSafeInteger(BATCH_WAIT_MS) ||
    BATCH_WAIT_MS < 1
) {
    throw new Error(
        "Invalid commentary batch configuration"
    );
}

const commentaryQueue = new TaskQueue({
    concurrency: 2,
    maxPending: 20
});

const batches = new Map();
let shuttingDown = false;

function shouldGenerateCommentary(matchId) {
    return AI_COMMENTARY_ENABLED && !shuttingDown &&
        (!REQUIRE_VIEWERS || getSubscriberCount(matchId) > 0);
}

function discardBatch(matchId) {
    const batch = batches.get(matchId);
    if (batch) {
        clearTimeout(batch.timer);
        batches.delete(matchId);
    }
}

async function processBatch(matchId, events) {
    if (!shouldGenerateCommentary(matchId)) return;

    let commentaries;

    try {
        commentaries =
            await generateBatchCommentary(events, {
                shouldContinue: () => shouldGenerateCommentary(matchId)
            });
    } catch (error) {
        console.error(
            `[Commentary Batch Failed] ${matchId}:`,
            error.message
        );

        return;
    }

    for (const item of commentaries) {
        try {
            const updated =
                await updateBallCommentary(
                    matchId,
                    item.seq,
                    item.commentary
                );

            if (!updated) {
                continue;
            }

            broadcastToMatch(matchId, {
                type: "commentary",
                matchId,
                seq: Number(updated.seq),
                commentary: updated.commentary,
                commentarySource:
                    updated.commentary_source,
                updatedAt:
                    updated.commentary_updated_at
            });

            console.log(
                `[AI Commentary] Ball ${item.seq}:`,
                updated.commentary
            );
        } catch (error) {
            console.error(
                `[Commentary Update Failed] Ball ${item.seq}:`,
                error.message
            );
        }
    }
}

function flushBatch(matchId) {
    const batch = batches.get(matchId);

    if (!batch || batch.events.length === 0) {
        return false;
    }

    clearTimeout(batch.timer);

    batches.delete(matchId);

    if (!shouldGenerateCommentary(matchId)) {
        return false;
    }

    const events = batch.events;

    const accepted = commentaryQueue.enqueue(
        () => processBatch(matchId, events)
    );

    if (!accepted) {
        console.warn(
            `[Commentary Queue Full] ${matchId}:`,
            events.map(event => event.seq)
        );

        return false;
    }

    console.log(
        `[Commentary Batch] ${matchId}:`,
        events.map(event => event.seq)
    );

    return true;
}


function enqueueCommentary(matchId, event) {

    if (!shouldGenerateCommentary(matchId)) {
        discardBatch(matchId);
        return false;
    }

    let batch = batches.get(matchId);

    if (!batch) {
        batch = {
            events: [],
            timer: setTimeout(
                () => flushBatch(matchId),
                BATCH_WAIT_MS
            )
        };

        batch.timer.unref();

        batches.set(matchId, batch);
    }

    batch.events.push(event);

    if (batch.events.length >= BATCH_SIZE) {
        return flushBatch(matchId);
    }

    return true;
}

function getCommentaryQueueStats() {
    return {
        ...commentaryQueue.getStats(),

        collectingBatches: batches.size,

        collectingDeliveries:
            [...batches.values()].reduce(
                (total, batch) =>
                    total + batch.events.length,
                0
            )
    };
}


async function stopCommentaryProcessor() {
    shuttingDown = true;

    for (const batch of batches.values()) {
        clearTimeout(batch.timer);
    }

    batches.clear();

    commentaryQueue.pending.length = 0;

    while (commentaryQueue.getStats().active > 0) {
        await new Promise(resolve =>
            setTimeout(resolve, 100)
        );
    }

    console.log("Commentary processor stopped");
}

module.exports = {
    enqueueCommentary,
    getCommentaryQueueStats,
    stopCommentaryProcessor
};