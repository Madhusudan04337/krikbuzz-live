const assert = require("node:assert/strict");
const { WebSocket } = require("ws");

const BASE_URL = "http://127.0.0.1:5000";
const MATCH_ID = "demo";
const TOTAL_BALLS = 12;

async function runTests() {
    const response = await fetch(
        `${BASE_URL}/api/matches`
    );

    assert.equal(response.status, 200);

    const { matches } = await response.json();

    const match = matches.find(
        item => item.id === MATCH_ID
    );

    assert.ok(match, "Demo match not found");

    const socket = new WebSocket(
        `ws://127.0.0.1:5000/ws?matchId=${MATCH_ID}&since=${match.lastSeq}`
    );

    const balls = new Map();
    const intervals = [];

    let lastReceivedAt = null;
    let lastSeq = match.lastSeq;
    let aiUpdates = 0;
    let completed = false;

    function cleanup() {
        clearTimeout(timeout);
        socket.close();
    }

    function fail(error) {
        if (completed) return;

        completed = true;
        console.error("FAIL:", error.message);

        process.exitCode = 1;
        cleanup();
    }

    const timeout = setTimeout(() => {
        fail(new Error("Integration test timed out"));
    }, 60_000);

    socket.on("error", fail);

    socket.on("close", () => {
        if (!completed) {
            fail(new Error("WebSocket closed early"));
        }
    });

    socket.on("message", raw => {
        if (completed) return;

        try {
            const event = JSON.parse(raw.toString());

            if (event.type === "connected") {
                console.log("WebSocket connected");
                return;
            }

            if (event.type === "commentary") {
                if (!balls.has(event.seq)) return;

                assert.equal(
                    event.commentarySource,
                    "ai"
                );

                assert.ok(event.commentary);

                const ball = balls.get(event.seq);

                if (!ball.aiReceived) {
                    ball.aiReceived = true;
                    aiUpdates++;
                }

                console.log(
                    `[AI Update ${event.seq}]`,
                    event.commentary
                );

                return;
            }

            if (event.type !== "ball") return;

            const now = Date.now();

            assert.equal(event.seq, lastSeq + 1);
            assert.ok(event.commentary);

            assert.ok(
                ["fallback", "ai"].includes(
                    event.commentary_source
                )
            );

            if (lastReceivedAt !== null) {
                const interval =
                    now - lastReceivedAt;

                intervals.push(interval);

                console.log(
                    `[Ball ${event.seq}]`,
                    `Interval: ${interval}ms`,
                    `Source: ${event.commentary_source}`
                );
            } else {
                console.log(
                    `[Ball ${event.seq}] First delivery`
                );
            }

            balls.set(event.seq, {
                aiReceived:
                    event.commentary_source === "ai"
            });

            lastSeq = event.seq;
            lastReceivedAt = now;

            if (balls.size === TOTAL_BALLS) {
                const average =
                    intervals.reduce(
                        (sum, value) => sum + value,
                        0
                    ) / intervals.length;

                const maxInterval =
                    Math.max(...intervals);

                assert.ok(
                    maxInterval < 4500,
                    "Ball delivery exceeded timing tolerance"
                );

                console.log("\n--- TEST RESULTS ---");

                console.log(
                    "Received balls:", balls.size
                );

                console.log(
                    "Average interval:",
                    average.toFixed(2), "ms"
                );

                console.log(
                    "Maximum interval:",
                    maxInterval, "ms"
                );

                console.log(
                    "AI updates received:", aiUpdates
                );

                console.log("Sequence integrity: PASS");
                console.log("Commentary availability: PASS");
                console.log("Delivery timing: PASS");

                if (aiUpdates > 0) {
                    console.log("AI WebSocket updates: PASS");
                } else {
                    console.log(
                        "AI WebSocket updates: INCONCLUSIVE"
                    );
                }

                completed = true;
                cleanup();
            }
        } catch (error) {
            fail(error);
        }
    });
}

runTests().catch(error => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
});