const WebSocket = require("ws");
const assert = require("node:assert/strict");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:5000";
const WS_URL = process.env.WS_URL || `${BASE_URL.replace(/^http/, "ws")}/ws`;

const REQUEST_COUNT = 10;

async function startTest() {
    const token = process.env.ADMIN_TOKEN;

    if (!token) {
        throw new Error("ADMIN_TOKEN is required");
    }

    const response = await fetch(
        `${BASE_URL}/api/matches`
    );

    const { matches } = await response.json();
    const match = matches.find(m => m.id === "demo");

    assert.ok(match, "Demo match not found");

    let lastSeq = match.lastSeq;
    const received = new Set();

    const socket = new WebSocket(
        `${WS_URL}?matchId=demo&since=${lastSeq}`
    );

    const timeout = setTimeout(() => {
        console.error("FAIL: Test timed out");
        socket.terminate();
        process.exit(1);
    }, 30000);

    socket.on("error", error => {
        console.error(error.message);
        process.exit(1);
    });

    let started = false;

    socket.on("message", async data => {
        try {
            const event = JSON.parse(data.toString());

            if (event.type === "ball") {
                assert.equal(
                    event.seq,
                    lastSeq + 1,
                    "Sequence gap or duplicate"
                );

                lastSeq = event.seq;
                received.add(event.seq);

                console.log("WebSocket received:", event.seq);
            }

            if (event.type === "connected" && !started) {
                started = true;

                console.log(
                    "Sending 10 concurrent admin requests..."
                );

                const requests = Array.from(
                    { length: REQUEST_COUNT },
                    () => fetch(
                        `${BASE_URL}/api/matches/demo/simulate`,
                        {
                            method: "POST",
                            headers: {
                                Authorization: `Bearer ${token}`
                            }
                        }
                    )
                );

                const responses = await Promise.all(requests);

                const sequences = await Promise.all(
                    responses.map(async response => {
                        assert.equal(response.status, 200);

                        const { ball } = await response.json();

                        return ball.seq;
                    })
                );

                assert.equal(
                    new Set(sequences).size,
                    REQUEST_COUNT,
                    "Duplicate API sequences"
                );

                console.log(
                    "API sequences:",
                    sequences.sort((a, b) => a - b)
                );

                while (!sequences.every(
                    seq => received.has(seq)
                )) {
                    await new Promise(
                        resolve => setTimeout(resolve, 100)
                    );
                }

                console.log("\nPASS: All admin requests succeeded");
                console.log("PASS: Unique sequence numbers");
                console.log("PASS: All admin events received");
                console.log("PASS: Correct broadcast order");

                clearTimeout(timeout);
                socket.close();
            }

        } catch (error) {
            console.error("FAIL:", error.message);
            socket.terminate();
            process.exit(1);
        }
    });
}

startTest().catch(error => {
    console.error("FAIL:", error.message);
    process.exit(1);
});