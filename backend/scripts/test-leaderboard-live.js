const assert = require("node:assert/strict");
const { WebSocket } = require("ws");

const BASE_URL = "http://127.0.0.1:5000";
const FAN_TOKEN = process.env.FAN_TOKEN;

let socket;
let timeout;

async function getLeaderboard() {
    const response = await fetch(
        `${BASE_URL}/api/matches/demo/leaderboard`
    );

    assert.equal(response.status, 200);

    const data = await response.json();

    return data.leaderboard;
}

async function submitPrediction() {
    for (let attempt = 1; attempt <= 20; attempt++) {
        const response = await fetch(
            `${BASE_URL}/api/matches`
        );

        const { matches } = await response.json();

        const match = matches.find(
            match => match.id === "demo"
        );

        assert.ok(match, "Demo match not found");

        const historyResponse = await fetch(
            `${BASE_URL}/api/matches/demo/balls?since=${
                Math.max(0, match.lastSeq - 1)
            }`
        );

        const { balls } = await historyResponse.json();

        const currentOver = Math.floor(
            match.scoreboard.legalBalls / 6
        );

        const lastBall = balls.find(
            ball =>
                ball.seq === match.lastSeq &&
                ball.innings === match.currentInnings
        );

        const nextOver =
            lastBall?.over_number === currentOver
                ? currentOver + 1
                : currentOver;

        if (nextOver >= 20) {
            await new Promise(resolve =>
                setTimeout(resolve, 3000)
            );

            continue;
        }

        const predictionResponse = await fetch(
            `${BASE_URL}/api/matches/demo/predictions`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${FAN_TOKEN}`
                },
                body: JSON.stringify({
                    innings: match.currentInnings,
                    over: nextOver,
                    bucket: "6-10"
                })
            }
        );

        const data = await predictionResponse.json();

        if (predictionResponse.status === 201) {
            return data.prediction;
        }

        assert.equal(
            predictionResponse.status,
            409,
            JSON.stringify(data)
        );

        console.log("Waiting for available over...");

        await new Promise(resolve =>
            setTimeout(resolve, 3000)
        );
    }

    throw new Error("Unable to submit prediction");
}

function cleanup() {
    clearTimeout(timeout);

    if (socket) {
        socket.close();
    }
}

function fail(error) {
    console.error("FAIL:", error.message);

    cleanup();

    process.exitCode = 1;
}

async function startTest() {
    assert.ok(FAN_TOKEN, "FAN_TOKEN is required");

    const response = await fetch(
        `${BASE_URL}/api/matches`
    );

    const { matches } = await response.json();

    const match = matches.find(
        match => match.id === "demo"
    );

    assert.ok(match, "Demo match not found");

    const tokenPayload = JSON.parse(
        Buffer.from(
            FAN_TOKEN.split(".")[1],
            "base64url"
        ).toString()
    );

    const userId = tokenPayload.sub;

    let prediction = null;
    let initialLeaderboard;
    let expectedPoints = null;
    let expectedAward = null;
    let checking = false;

    socket = new WebSocket(
        `ws://127.0.0.1:5000/ws?matchId=demo&since=${match.lastSeq}`
    );

    timeout = setTimeout(() => {
        fail(new Error("Leaderboard test timed out"));
    }, 180000);

    socket.on("error", fail);

    socket.on("message", async raw => {
        try {
            const event = JSON.parse(raw.toString());

            if (event.type === "connected") {
                console.log("PASS: WebSocket connected");

                initialLeaderboard =
                    await getLeaderboard();

                console.log(
                    "Initial leaderboard:",
                    initialLeaderboard
                );

                prediction = await submitPrediction();

                console.log(
                    "PASS: Prediction submitted",
                    prediction
                );

                return;
            }

            if (!prediction) return;

            if (event.type === "ball") {
                const settlement = event.settlement;

                if (
                    settlement &&
                    event.innings === prediction.innings &&
                    settlement.over === prediction.over
                ) {
                    assert.ok(settlement.settledCount > 0);

                    const buckets = [
                        "0-5", "6-10", "11+"
                    ];

                    const difference = Math.abs(
                        buckets.indexOf(prediction.bucket) -
                        buckets.indexOf(settlement.actualBucket)
                    );

                    expectedAward =
                        difference === 0 ? 10 :
                        difference === 1 ? 3 : 0;

                } else if (
                    event.innings === prediction.innings &&
                    event.inningsCompleted &&
                    event.over_number < prediction.over &&
                    event.unplayedPredictions > 0
                ) {
                    expectedAward = 0;
                }

                if (expectedAward !== null) {
                    const previousPoints =
                        initialLeaderboard.find(
                            row => row.userId === userId
                        )?.points ?? 0;

                    expectedPoints =
                        previousPoints + expectedAward;

                    console.log(
                        "PASS: Prediction automatically settled"
                    );

                    console.log(
                        "Expected awarded points:",
                        expectedAward
                    );
                }

                return;
            }

            if (
                event.type === "leaderboard" &&
                expectedPoints !== null &&
                !checking
            ) {
                checking = true;

                assert.equal(event.matchId, "demo");

                const updatedFan =
                    event.leaderboard.find(
                        row => row.userId === userId
                    );

                assert.ok(updatedFan);

                assert.equal(
                    updatedFan.points,
                    expectedPoints
                );

                console.log(
                    "PASS: Correct leaderboard points"
                );

                const restLeaderboard =
                    await getLeaderboard();

                assert.deepEqual(
                    event.leaderboard,
                    restLeaderboard
                );

                console.log(
                    "PASS: WebSocket and REST leaderboard match"
                );

                console.log(
                    "Updated leaderboard:",
                    event.leaderboard
                );

                console.log(
                    "\n--- LIVE LEADERBOARD TEST PASSED ---"
                );

                cleanup();
            }

        } catch (error) {
            fail(error);
        }
    });
}

startTest().catch(fail);