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

const router = express.Router();

router.get("/", listMatches);

router.get("/:id/balls", listBalls);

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

module.exports = router;