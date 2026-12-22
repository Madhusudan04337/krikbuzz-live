const express = require("express");

const {
    listMatches,
    listBalls,
    triggerSimulation
} = require("../controllers/match.controller");

const {
    authenticate,
    authorize
} = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/", listMatches);

router.get("/:id/balls", listBalls);

router.post(
    "/:id/simulate",
    authenticate,
    authorize("admin"),
    triggerSimulation
);

module.exports = router;