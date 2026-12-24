const WINDOW_MS = 10_000;
const MAX_MESSAGES = 5;

const userRequests = new Map();

function chatRateLimit(req, res, next) {
    const userId = req.user.id;
    const now = Date.now();

    const timestamps = userRequests.get(userId) || [];

    const recentRequests = timestamps.filter(
        timestamp => now - timestamp < WINDOW_MS
    );

    if (recentRequests.length >= MAX_MESSAGES) {
        const retryAfter = Math.ceil(
            (WINDOW_MS - (now - recentRequests[0])) / 1000
        );

        res.set("Retry-After", String(retryAfter));

        return res.status(429).json({
            error: "Too many chat messages",
            retryAfter
        });
    }

    recentRequests.push(now);

    userRequests.set(userId, recentRequests);

    next();
}

// Remove expired entries to prevent memory accumulation.
const cleanupTimer = setInterval(() => {
    const now = Date.now();

    for (const [userId, timestamps] of userRequests) {
        const recentRequests = timestamps.filter(
            timestamp => now - timestamp < WINDOW_MS
        );

        if (recentRequests.length === 0) {
            userRequests.delete(userId);
        } else {
            userRequests.set(userId, recentRequests);
        }
    }
}, 60_000);

cleanupTimer.unref();

module.exports = {
    chatRateLimit
};