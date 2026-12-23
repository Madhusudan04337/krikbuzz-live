const assert = require("node:assert/strict");

const BASE_URL = "http://127.0.0.1:5000";

const FAN_TOKEN = process.env.FAN_TOKEN;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

async function predict(matchId, body, token) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
        `${BASE_URL}/api/matches/${matchId}/predictions`,
        {
            method: "POST",
            headers,
            body: JSON.stringify(body)
        }
    );

    return {
        status: response.status,
        data: await response.json()
    };
}

function verify(name, result, expectedStatus) {
    assert.equal(
        result.status,
        expectedStatus,
        `${name}: ${JSON.stringify(result.data)}`
    );

    console.log(`PASS: ${name} (${result.status})`);
}

async function getPredictionState() {
    const response = await fetch(
        `${BASE_URL}/api/matches`
    );

    const { matches } = await response.json();

    const match = matches.find(m => m.id === "demo");

    assert.ok(match, "Demo match not found");

    const historyResponse = await fetch(
        `${BASE_URL}/api/matches/demo/balls?since=${Math.max(
            0, match.lastSeq - 1
        )}`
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

    return {
        innings: match.currentInnings,
        over: nextOver,
        bucket: "6-10",
        lastBall
    };
}

async function startTest() {
    assert.ok(FAN_TOKEN, "FAN_TOKEN is required");
    assert.ok(ADMIN_TOKEN, "ADMIN_TOKEN is required");

    const sample = {
        innings: 1,
        over: 0,
        bucket: "6-10"
    };

    verify(
        "Missing authentication",
        await predict("demo", sample),
        401
    );

    verify(
        "Invalid authentication",
        await predict("demo", sample, "invalid-token"),
        401
    );

    verify(
        "Admin prediction rejected",
        await predict("demo", sample, ADMIN_TOKEN),
        403
    );

    verify(
        "Invalid innings",
        await predict(
            "demo",
            { ...sample, innings: 0 },
            FAN_TOKEN
        ),
        400
    );

    verify(
        "Invalid over",
        await predict(
            "demo",
            { ...sample, over: 20 },
            FAN_TOKEN
        ),
        400
    );

    verify(
        "Invalid bucket",
        await predict(
            "demo",
            { ...sample, bucket: "5-15" },
            FAN_TOKEN
        ),
        400
    );

    verify(
        "Unknown match",
        await predict(
            "unknown-match",
            sample,
            FAN_TOKEN
        ),
        404
    );

    let state = await getPredictionState();

    verify(
        "Incorrect innings",
        await predict(
            "demo",
            {
                innings: state.innings + 1,
                over: 0,
                bucket: "6-10"
            },
            FAN_TOKEN
        ),
        409
    );

    if (state.lastBall) {
        verify(
            "Started over is locked",
            await predict(
                "demo",
                {
                    innings: state.innings,
                    over: state.lastBall.over_number,
                    bucket: "6-10"
                },
                FAN_TOKEN
            ),
            409
        );
    } else {
        console.log(
            "SKIP: No delivery in current innings"
        );
    }

    let created = false;

    for (let attempt = 1; attempt <= 15; attempt++) {
        state = await getPredictionState();

        if (state.over >= 20) {
            console.log("Waiting for next innings...");

            await new Promise(
                resolve => setTimeout(resolve, 3000)
            );

            continue;
        }

        const body = {
            innings: state.innings,
            over: state.over,
            bucket: state.bucket
        };

        console.log("Testing prediction:", body);

        const results = await Promise.all([
            predict("demo", body, FAN_TOKEN),
            predict("demo", body, FAN_TOKEN)
        ]);

        const statuses = results
            .map(result => result.status)
            .sort((a, b) => a - b);

        if (statuses[0] === 201 && statuses[1] === 409) {
            const successful = results.find(
                result => result.status === 201
            );

            const rejected = results.find(
                result => result.status === 409
            );

            assert.match(
                rejected.data.error,
                /already predicted/i
            );

            assert.equal(
                successful.data.prediction.status,
                "pending"
            );

            assert.equal(
                successful.data.prediction.points,
                0
            );

            console.log("PASS: Valid prediction (201)");
            console.log("PASS: Duplicate prediction (409)");
            console.log("PASS: Concurrent duplicate prevention");

            console.log(
                "Saved prediction:",
                successful.data.prediction
            );

            created = true;
            break;
        }

        assert.ok(
            statuses.every(status => status === 409),
            JSON.stringify(results)
        );

        console.log(
            "Prediction unavailable; retrying..."
        );

        await new Promise(
            resolve => setTimeout(resolve, 3000)
        );
    }

    assert.ok(
        created,
        "Could not test a new prediction within retry limit"
    );

    console.log("\n--- PREDICTION API TEST PASSED ---");
}

startTest().catch(error => {
    console.error("FAIL:", error.message);
    process.exit(1);
});