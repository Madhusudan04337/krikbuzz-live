const pool = require("../config/db");

const {
    broadcastToMatch
} = require("../websocket/ws.hub");

const {
    calculateScoreboard,
    isInningsComplete
} = require("../simulator/scoring");

const {
    generateBall
} = require("../simulator/ball.generator");

const {
    settleOverPredictions,
    settleRemainingPredictions
} = require("./prediction.settlement.service");

const {
    buildLeaderboard
} = require("./leaderboard.service");

const {
    generateFallbackCommentary
} = require("../simulator/commentary");

const {
    enqueueCommentary
} = require("./commentary.processor");

async function simulateBallTransaction(matchId = "demo") {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Lock match to prevent concurrent sequence updates.
        const matchResult = await client.query(
            `SELECT * FROM matches
             WHERE id = $1
             FOR UPDATE`,
            [matchId]
        );

        const match = matchResult.rows[0];

        if (!match || match.status !== "live") {
            throw new Error("Live match not found");
        }

        // Retrieve current innings.
        const inningsResult = await client.query(
            `SELECT * FROM innings
             WHERE match_id = $1
             AND innings_number = $2`,
            [matchId, match.current_innings]
        );

        const innings = inningsResult.rows[0];

        if (!innings) {
            throw new Error("Current innings not found");
        }

        // Retrieve existing deliveries.
        const ballsResult = await client.query(
            `SELECT * FROM balls
             WHERE innings_id = $1
             ORDER BY seq`,
            [innings.id]
        );

        const previousScore = calculateScoreboard(
            ballsResult.rows
        );

        const ball = generateBall();

        const seq = Number(match.last_seq) + 1;

        const overNumber = Math.floor(
            previousScore.legalBalls / 6
        );

        const ballNumber =
            (previousScore.legalBalls % 6) + 1;

        const fallbackCommentary =
            generateFallbackCommentary({
                ...ball,
                battingTeam: innings.batting_team
            });

        // Persist the new delivery.
        const insertResult = await client.query(
            `
    INSERT INTO balls (
        match_id,
        innings_id,
        seq,
        over_number,
        ball_number,
        batter_runs,
        extra_runs,
        extra_type,
        is_wicket,
        is_legal,
        commentary,
        commentary_source,
        commentary_updated_at
    )
    VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, 'fallback', NOW()
    )
    RETURNING *
    `,
            [
                matchId,
                innings.id,
                seq,
                overNumber,
                ballNumber,
                ball.batter_runs,
                ball.extra_runs,
                ball.extra_type,
                ball.is_wicket,
                ball.is_legal,
                fallbackCommentary
            ]
        );

        const savedBall = insertResult.rows[0];

        const scoreboard = calculateScoreboard([
            ...ballsResult.rows,
            savedBall
        ]);

        await client.query(
            `UPDATE matches
             SET last_seq = $1
             WHERE id = $2`,
            [seq, matchId]
        );

        // Even-numbered innings are chasing innings.
        let target = null;

        if (innings.innings_number % 2 === 0) {
            const targetResult = await client.query(
                `SELECT COALESCE(
                    SUM(b.batter_runs + b.extra_runs), 0
                 ) AS runs
                 FROM balls b
                 JOIN innings i ON b.innings_id = i.id
                 WHERE i.match_id = $1
                 AND i.innings_number = $2`,
                [matchId, innings.innings_number - 1]
            );

            target = Number(targetResult.rows[0].runs) + 1;
        }

        const completed = isInningsComplete(
            scoreboard,
            target
        );

        const overCompleted =
            savedBall.is_legal &&
            scoreboard.legalBalls % 6 === 0;

        let settlement = null;
        let unplayedPredictions = 0;

        if (overCompleted || completed) {
            settlement = await settleOverPredictions(
                client,
                innings.id,
                overNumber
            );

            console.log("[Prediction Settlement]", {
                innings: innings.innings_number,
                over: overNumber,
                ...settlement
            });
        }

        if (completed) {
            unplayedPredictions =
                await settleRemainingPredictions(
                    client,
                    innings.id,
                    overNumber
                );
        }

        if (completed) {
            await client.query(
                `UPDATE innings
                 SET status = 'completed'
                 WHERE id = $1`,
                [innings.id]
            );

            const nextInnings =
                innings.innings_number + 1;

            const battingTeam = nextInnings % 2 === 1
                ? match.team_a
                : match.team_b;

            const bowlingTeam = nextInnings % 2 === 1
                ? match.team_b
                : match.team_a;

            await client.query(
                `INSERT INTO innings (
                    match_id,
                    innings_number,
                    batting_team,
                    bowling_team,
                    status
                )
                VALUES ($1,$2,$3,$4,'live')`,
                [
                    matchId,
                    nextInnings,
                    battingTeam,
                    bowlingTeam
                ]
            );

            await client.query(
                `UPDATE matches
                 SET current_innings = $1
                 WHERE id = $2`,
                [nextInnings, matchId]
            );
        }

        const event = {
            ...savedBall,
            type: "ball",
            seq,
            innings: innings.innings_number,
            battingTeam: innings.batting_team,
            scoreboard,
            target,
            inningsCompleted: completed,
            overCompleted,
            settlement,
            unplayedPredictions
        };

        await client.query("COMMIT");

        try {
            broadcastToMatch(matchId, event);
        } catch (error) {
            console.error("Broadcast error:", error.message);
        }

        try {
            enqueueCommentary(matchId, event);
        } catch (error) {
            console.error(
                "Commentary enqueue error:",
                error.message
            );
        }

        const leaderboardChanged =
            (settlement?.settledCount ?? 0) > 0 ||
            unplayedPredictions > 0;

        if (leaderboardChanged) {
            try {
                const leaderboard = await buildLeaderboard(
                    matchId,
                    client
                );

                broadcastToMatch(matchId, {
                    type: "leaderboard",
                    matchId,
                    leaderboard
                });

                console.log(
                    "[Leaderboard Updated]",
                    matchId
                );

            } catch (error) {
                console.error(
                    "Leaderboard broadcast error:",
                    error.message
                );
            }
        }

        return event;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}

const simulationQueues = new Map();

function simulateBall(matchId = "demo") {
    const previous = simulationQueues.get(matchId)
        || Promise.resolve();

    const next = previous
        .catch(() => { })
        .then(() => simulateBallTransaction(matchId));

    simulationQueues.set(matchId, next);

    function cleanup() {
        if (simulationQueues.get(matchId) === next) {
            simulationQueues.delete(matchId);
        }
    }

    next.then(cleanup, cleanup);

    return next;
}

module.exports = { simulateBall };