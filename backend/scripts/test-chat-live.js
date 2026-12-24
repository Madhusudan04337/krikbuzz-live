const assert = require("node:assert/strict");
const { WebSocket } = require("ws");

const BASE_URL = "http://127.0.0.1:5000";
const FAN_TOKEN = process.env.FAN_TOKEN;

const sockets = [];

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

async function runTests() {
    assert.ok(FAN_TOKEN, "FAN_TOKEN is required");

    const response = await fetch(
        `${BASE_URL}/api/matches`
    );

    assert.equal(response.status, 200);

    const { matches } = await response.json();

    const match = matches.find(
        match => match.id === "demo"
    );

    assert.ok(match, "Demo match not found");

    const text = `Live chat test ${Date.now()}`;

    const clients = Array.from(
        { length: 3 },
        (_, index) => {
            const socket = new WebSocket(
                `ws://127.0.0.1:5000/ws?matchId=demo&since=${match.lastSeq}`
            );

            sockets.push(socket);

            let resolveMessage;

            const received = new Promise(resolve => {
                resolveMessage = resolve;
            });

            const connected = new Promise(
                (resolve, reject) => {
                    socket.on("error", reject);

                    socket.on("message", raw => {
                        const event = JSON.parse(
                            raw.toString()
                        );

                        if (event.type === "connected") {
                            console.log(
                                `PASS: Client ${index + 1} connected`
                            );

                            resolve();
                        }

                        if (
                            event.type === "chat" &&
                            event.message?.text === text
                        ) {
                            resolveMessage(event);
                        }
                    });
                }
            );

            return { connected, received };
        }
    );

    await Promise.all(
        clients.map(client => client.connected)
    );

    console.log("Waiting for clean rate-limit window...");
    await sleep(10_500);

    const startedAt = Date.now();

    const chatResponse = await fetch(
        `${BASE_URL}/api/matches/demo/chat`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${FAN_TOKEN}`
            },
            body: JSON.stringify({ text })
        }
    );

    assert.equal(chatResponse.status, 201);

    const { message } = await chatResponse.json();

    console.log("PASS: Chat message persisted");
    console.log("Message ID:", message.id);

    const events = await Promise.all(
        clients.map(client => client.received)
    );

    events.forEach((event, index) => {
        assert.equal(event.type, "chat");
        assert.equal(event.matchId, "demo");
        assert.deepEqual(event.message, message);

        console.log(
            `PASS: Client ${index + 1} received matching chat message`
        );
    });

    console.log(
        "End-to-end test duration:",
        Date.now() - startedAt,
        "ms"
    );

    console.log(
        "\n--- LIVE CHAT TEST PASSED ---"
    );
}

const timeout = setTimeout(() => {
    console.error("FAIL: Chat test timed out");

    sockets.forEach(socket => socket.terminate());

    process.exit(1);
}, 30_000);

runTests()
    .catch(error => {
        console.error("FAIL:", error.message);
        process.exitCode = 1;
    })
    .finally(() => {
        clearTimeout(timeout);

        sockets.forEach(socket => socket.close());
    });