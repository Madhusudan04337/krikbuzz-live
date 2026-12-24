const assert = require("node:assert/strict");
const { WebSocket } = require("ws");

const BASE_URL = "http://127.0.0.1:5000";
const FAN_TOKEN = process.env.FAN_TOKEN;

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

let socket;

async function sendMessage(text) {
    const response = await fetch(
        `${BASE_URL}/api/matches/demo/chat`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${FAN_TOKEN}`
            },
            body: JSON.stringify({ text }),
            signal: AbortSignal.timeout(40_000)
        }
    );

    return {
        status: response.status,
        body: await response.json()
    };
}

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

    assert.ok(match);

    const receivedMessages = [];

    socket = new WebSocket(
        `ws://127.0.0.1:5000/ws?matchId=demo&since=${match.lastSeq}`
    );

    await new Promise((resolve, reject) => {
        socket.on("error", reject);

        socket.on("message", raw => {
            const event = JSON.parse(raw.toString());

            if (event.type === "connected") {
                resolve();
            }

            if (event.type === "chat") {
                receivedMessages.push(event.message);
            }
        });
    });

    console.log("PASS: WebSocket connected");

    await sleep(10_500);

    const safeText =
        `Fantastic cricket performance! ${Date.now()}`;

    const abusiveText =
        `You are a worthless idiot. ${Date.now()}`;

    const approved = await sendMessage(safeText);

    assert.equal(approved.status, 201);

    console.log("PASS: Safe message accepted");

    const deadline = Date.now() + 3000;

    while (
        !receivedMessages.some(
            message => message.text === safeText
        ) &&
        Date.now() < deadline
    ) {
        await sleep(100);
    }

    const broadcastMessage = receivedMessages.find(
        message => message.text === safeText
    );

    assert.deepEqual(
        broadcastMessage,
        approved.body.message
    );

    console.log("PASS: Approved message broadcast");

    const rejected = await sendMessage(abusiveText);

    assert.equal(rejected.status, 422);

    console.log("PASS: Abusive message rejected");

    await sleep(2000);

    assert.equal(
        receivedMessages.some(
            message => message.text === abusiveText
        ),
        false
    );

    assert.equal(socket.readyState, WebSocket.OPEN);

    console.log("PASS: Abusive message not broadcast");

    console.log(
        "\n--- MODERATED CHAT TEST PASSED ---"
    );
}

const timeout = setTimeout(() => {
    console.error("FAIL: Test timed out");
    socket?.terminate();
    process.exit(1);
}, 120_000);

runTests()
    .catch(error => {
        console.error("FAIL:", error.message);
        process.exitCode = 1;
    })
    .finally(() => {
        clearTimeout(timeout);
        socket?.close();
    });