const {
    getMatches,
    getBalls
} = require("../services/match.service");

const {
    simulateBall
} = require("../services/simulator.service");

const {
    findMatchById
} = require("../repositories/match.repository");

async function listMatches(req, res) {
    try {
        const matches = await getMatches();

        return res.status(200).json({ matches });

    } catch (error) {
        console.error(
            "Match listing error:",
            error.message
        );

        return res.status(500).json({
            message: "Failed to retrieve matches"
        });
    }
}

async function listBalls(req, res) {
    try {
        const { id } = req.params;
        const rawSince = req.query.since ?? "0";

        const since = Number(rawSince);

        if (
            typeof rawSince !== "string" ||
            !/^\d+$/.test(rawSince) ||
            !Number.isSafeInteger(since) ||
            since < 0
        ) {
            return res.status(400).json({
                message: "Invalid sequence number"
            });
        }

        const balls = await getBalls(id, since);

        if (balls === null) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        return res.status(200).json({ balls });

    } catch (error) {
        console.error(
            "Ball history error:",
            error.message
        );

        return res.status(500).json({
            message: "Failed to retrieve balls"
        });
    }
}

async function triggerSimulation(req, res) {
    try {
        const { id } = req.params;

        const match = await findMatchById(id);

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        if (match.status !== "live") {
            return res.status(409).json({
                message: "Match is not live"
            });
        }

        const ball = await simulateBall(id);

        return res.status(200).json({ ball });

    } catch (error) {
        console.error(
            "Simulation error:",
            error.message
        );

        return res.status(500).json({
            message: "Failed to simulate ball"
        });
    }
}

module.exports = {
    listMatches,
    listBalls,
    triggerSimulation
};