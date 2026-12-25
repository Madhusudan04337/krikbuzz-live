const express = require("express");

const {
    createPrediction
} = require("../controllers/prediction.controller");

const {
    listMatches,
    listBalls,
    triggerSimulation
} = require("../controllers/match.controller");

const {
    authenticate,
    authorize
} = require("../middleware/auth.middleware");

const {
    listLeaderboard
} = require("../controllers/leaderboard.controller");

const {
    createChat,
    listChatMessages
} = require("../controllers/chat.controller");

const {
    chatRateLimit
} = require("../middleware/chatRateLimit.middleware");

const {
    askQuestion
} = require("../controllers/ask.controller");

const {
    askRateLimit
} = require("../middleware/askRateLimit.middleware");

const router = express.Router();

router.get("/", listMatches);

router.get("/:id/balls", listBalls);

router.get("/:id/chat", listChatMessages);

router.post(
    "/:id/chat",
    authenticate,
    authorize("fan"),
    chatRateLimit,
    createChat
);

router.post(
    "/:id/simulate",
    authenticate,
    authorize("admin"),
    triggerSimulation
);

router.post(
    "/:id/predictions",
    authenticate,
    authorize("fan"),
    createPrediction
);

router.get("/:id/leaderboard", listLeaderboard);

router.post(
    "/:id/chat",
    authenticate,
    authorize("fan"),
    chatRateLimit,
    createChat
);

router.post(
    "/:id/ask",
    authenticate,
    askRateLimit,
    askQuestion
);

module.exports = router;