    const WINDOW_MS = 60_000;

const MAX_REQUESTS = Number(
    process.env.AI_MAX_REQUESTS_PER_MINUTE || 14
);

const MAX_COMMENTARY_REQUESTS = Number(
    process.env.AI_COMMENTARY_MAX_REQUESTS_PER_MINUTE || 8
);

const COOLDOWN_MS = Number(
    process.env.AI_QUOTA_COOLDOWN_MS || 60_000
);

if (
    !Number.isSafeInteger(MAX_REQUESTS) ||
    MAX_REQUESTS < 1 ||
    !Number.isSafeInteger(MAX_COMMENTARY_REQUESTS) ||
    MAX_COMMENTARY_REQUESTS < 1 ||
    MAX_COMMENTARY_REQUESTS > MAX_REQUESTS ||
    !Number.isSafeInteger(COOLDOWN_MS) ||
    COOLDOWN_MS < 1
) {
    throw new Error("Invalid AI rate limit configuration");
}

let requests = [];
let cooldownUntil = 0;

function removeExpiredRequests(now) {
    requests = requests.filter(
        request => now - request.timestamp < WINDOW_MS
    );
}

function acquireAIRequest(feature = "interactive") {
    const now = Date.now();

    removeExpiredRequests(now);

    if (now < cooldownUntil) {
        return false;
    }

    if (requests.length >= MAX_REQUESTS) {
        return false;
    }

    if (feature === "commentary") {
        const commentaryCount = requests.filter(
            request => request.feature === "commentary"
        ).length;

        if (commentaryCount >= MAX_COMMENTARY_REQUESTS) {
            return false;
        }
    }

    requests.push({
        feature,
        timestamp: now
    });

    return true;
}

function activateCooldown(duration = COOLDOWN_MS) {
    cooldownUntil = Math.max(
        cooldownUntil,
        Date.now() + duration
    );
}

function getAIUsage() {
    const now = Date.now();

    removeExpiredRequests(now);

    return {
        totalRequests: requests.length,

        commentaryRequests: requests.filter(
            request => request.feature === "commentary"
        ).length,

        maxRequests: MAX_REQUESTS,

        maxCommentaryRequests:
            MAX_COMMENTARY_REQUESTS,

        cooldownRemainingMs: Math.max(
            0,
            cooldownUntil - now
        )
    };
}

module.exports = {
    acquireAIRequest,
    activateCooldown,
    getAIUsage
};