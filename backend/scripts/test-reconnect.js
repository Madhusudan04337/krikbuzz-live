const WebSocket = require("ws");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:5000";
const WS_URL = process.env.WS_URL || `${BASE_URL.replace(/^http/, "ws")}/ws`;

let lastSeq = 0;
let received = 0;
let reconnected = false;

async function startTest() {
    const response = await fetch(
        `${BASE_URL}/api/matches`
    );

    const { matches } = await response.json();

    const match = matches.find(m => m.id === "demo");

    lastSeq = match.lastSeq;

    connect();
}

function connect() {
    received = 0;

    console.log("\nConnecting with since:", lastSeq);

    const socket = new WebSocket(
        `${WS_URL}?matchId=demo&since=${lastSeq}`
    );

    socket.on("message", (data) => {
        const event = JSON.parse(data.toString());

        if (event.type !== "ball") return;

        const expected = lastSeq + 1;

        if (event.seq !== expected) {
            console.error(
                "FAIL: Expected", expected,
                "but received", event.seq
            );

            process.exit(1);
        }

        lastSeq = event.seq;
        received++;

        console.log(
            "Received:", event.seq,
            "| Score:", event.scoreboard.runs +
                "/" + event.scoreboard.wickets,
            "| Sequence: OK"
        );

        if (!reconnected && received === 3) {
            console.log("\nDisconnecting at:", lastSeq);
            socket.close();
        }

        if (reconnected && received === 8) {
            console.log("\nPASS: Reconnection successful");
            console.log("PASS: No missing deliveries");
            console.log("PASS: No duplicate deliveries");
            console.log("PASS: Correct sequence order");

            clearTimeout(timeout);
            socket.close();
        }
    });

    socket.on("close", () => {
        if (!reconnected && received === 3) {
            reconnected = true;

            console.log(
                "Waiting 15 seconds while simulator runs..."
            );

            setTimeout(connect, 15000);
        } else if (!reconnected || received < 8) {
            console.error("FAIL: Unexpected disconnection");
            process.exit(1);
        }
    });

    socket.on("error", (error) => {
        console.error(error.message);
        process.exit(1);
    });
}

const timeout = setTimeout(() => {
    console.error("FAIL: Test timed out");
    process.exit(1);
}, 90000);

startTest().catch(error => {
    console.error(error.message);
    process.exit(1);
});