
const { rateLimit } = require("express-rate-limit");

const loginRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        error: "Too many login attempts. Please try again later."
    }
});

const signupRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        error: "Too many signup attempts. Please try again later."
    }
});

module.exports = {
    loginRateLimit,
    signupRateLimit
};
