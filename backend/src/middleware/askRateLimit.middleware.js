const WINDOW_MS = 60_000;
const MAX_QUESTIONS = 3;

const requestHistory = new Map();

function askRateLimit(req, res, next) {
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            error: "Authentication required"
        });
    }

    const now = Date.now();

    const timestamps = (
        requestHistory.get(userId) || []
    ).filter(
        timestamp => now - timestamp < WINDOW_MS
    );

    if (timestamps.length >= MAX_QUESTIONS) {
        const retryAfter = Math.max(
            1,
            Math.ceil(
                (timestamps[0] + WINDOW_MS - now)
                / 1000
            )
        );

        res.setHeader(
            "Retry-After",
            String(retryAfter)
        );

        return res.status(429).json({
            error: "Too many questions. Please try again later.",
            retryAfter
        });
    }

    timestamps.push(now);

    requestHistory.set(userId, timestamps);

    next();
}

const cleanupTimer = setInterval(() => {
    const now = Date.now();

    for (const [userId, timestamps]
        of requestHistory) {

        const active = timestamps.filter(
            timestamp =>
                now - timestamp < WINDOW_MS
        );

        if (active.length === 0) {
            requestHistory.delete(userId);
        } else {
            requestHistory.set(userId, active);
        }
    }
}, WINDOW_MS);

cleanupTimer.unref();

module.exports = {
    askRateLimit
};