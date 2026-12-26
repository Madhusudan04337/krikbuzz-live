const WebSocket = require("ws");

const CLIENT_COUNT = 50;
const BALLS_PER_CLIENT = 5;

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:5000";
const WS_URL = process.env.WS_URL || `${BASE_URL.replace(/^http/, "ws")}/ws`;

const sockets = [];
const latencies = [];

let connected = 0;
let completed = 0;
let totalDeliveries = 0;
let finished = false;

function fail(message) {
    if (finished) return;

    finished = true;

    console.error("FAIL:", message);

    for (const socket of sockets) {
        socket.terminate();
    }

    process.exit(1);
}

async function startTest() {
    const response = await fetch(
        `${BASE_URL}/api/matches`
    );

    const { matches } = await response.json();

    const match = matches.find(m => m.id === "demo");

    if (!match) {
        throw new Error("Demo match not found");
    }

    console.log("Starting WebSocket load test...");
    console.log("Clients:", CLIENT_COUNT);
    console.log("Starting sequence:", match.lastSeq);

    for (let i = 0; i < CLIENT_COUNT; i++) {
        createClient(i + 1, match.lastSeq);
    }
}

function createClient(clientId, since) {
    let lastSeq = since;
    let received = 0;

    const socket = new WebSocket(
        `${WS_URL}?matchId=demo&since=${since}`
    );

    sockets.push(socket);

    socket.on("open", () => {
        connected++;

        if (connected === CLIENT_COUNT) {
            console.log("All 50 clients connected");
        }
    });

    socket.on("message", (data) => {
        if (finished || received >= BALLS_PER_CLIENT) {
            return;
        }

        const event = JSON.parse(data.toString());

        if (event.type !== "ball") return;

        if (event.seq !== lastSeq + 1) {
            return fail(
                `Client ${clientId}: invalid sequence`
            );
        }

        lastSeq = event.seq;
        received++;
        totalDeliveries++;

        const latency =
            Date.now() - new Date(event.created_at).getTime();

        latencies.push(latency);

        if (received === BALLS_PER_CLIENT) {
            completed++;

            console.log(
                `Client ${clientId}: PASS`
            );

            if (completed === CLIENT_COUNT) {
                printResults();
            }
        }
    });

    socket.on("error", error => {
        fail(`Client ${clientId}: ${error.message}`);
    });

    socket.on("close", () => {
        if (!finished && received < BALLS_PER_CLIENT) {
            fail(`Client ${clientId} disconnected`);
        }
    });
}

function printResults() {
    const average = latencies.reduce(
        (sum, value) => sum + value, 0
    ) / latencies.length;

    const maximum = Math.max(...latencies);

    console.log("\n--- LOAD TEST RESULTS ---");

    console.log("Connected clients:", connected);
    console.log("Completed clients:", completed);
    console.log("Total deliveries:", totalDeliveries);
    console.log("Average latency:", average.toFixed(2), "ms");
    console.log("Maximum latency:", maximum, "ms");

    console.log("PASS: No missing deliveries");
    console.log("PASS: No duplicate deliveries");
    console.log("PASS: Correct sequence ordering");

    if (maximum > 1000) {
        return fail("Delivery latency exceeded 1 second");
    }

    console.log("PASS: Delivery latency within 1 second");

    finished = true;

    clearTimeout(timeout);

    for (const socket of sockets) {
        socket.close();
    }
}

const timeout = setTimeout(() => {
    fail("Load test timed out");
}, 60000);

startTest().catch(error => fail(error.message));