const { WebSocketServer, WebSocket } = require("ws");

const {
    subscribeClient,
    unsubscribeClient,
    finishReplay,
    getSubscriberCount
} = require("./ws.hub");

const {
    findMatchById
} = require("../repositories/match.repository");

const {
    getBalls
} = require("../services/match.service");

function initializeWebSocket(server) {
    const wss = new WebSocketServer({
        server,
        path: "/ws"
    });

    wss.on("error", (error) => {
        console.error(
            "WebSocket server error:",
            error.message
        );
    });

    wss.on("connection", async (socket, request) => {
        let matchId = null;

        socket.isAlive = true;

        socket.on("pong", () => {
            socket.isAlive = true;
        });

        socket.on("error", (error) => {
            console.error(
                "WebSocket client error:",
                error.message
            );
        });

        socket.on("close", () => {
            if (matchId) {
                unsubscribeClient(matchId, socket);

                console.log(
                    `Client disconnected from ${matchId}`
                );
            }
        });

        try {
            const url = new URL(
                request.url,
                "http://localhost"
            );

            matchId = url.searchParams.get("matchId");

            const rawSince =
                url.searchParams.get("since") ?? "0";

            const since = Number(rawSince);

            // Validate match ID.
            if (!matchId) {
                socket.close(1008, "Match ID required");
                return;
            }

            // Validate sequence number.
            if (
                !/^\d+$/.test(rawSince) ||
                !Number.isSafeInteger(since) ||
                since < 0
            ) {
                socket.close(1008, "Invalid sequence number");
                return;
            }

            const match = await findMatchById(matchId);

            if (!match) {
                socket.close(1008, "Match not found");
                return;
            }

            if (since > Number(match.last_seq)) {
                socket.close(1008, "Sequence exceeds match history");
                return;
            }

            if (socket.readyState !== WebSocket.OPEN) {
                return;
            }

            // Subscribe before retrieving history.
            subscribeClient(matchId, socket, since);

            socket.send(JSON.stringify({
                type: "connected",
                matchId,
                since,
                message: "Connected to Krikbuzz Live"
            }));

            // Retrieve missed deliveries.
            const historicalBalls = await getBalls(
                matchId,
                since
            );

            if (socket.readyState !== WebSocket.OPEN) {
                return;
            }

            if (historicalBalls === null) {
                socket.close(1008, "Match not found");
                return;
            }

            // Replay history and buffered deliveries.
            finishReplay(
                matchId,
                socket,
                historicalBalls
            );

            console.log(
                `Client connected to ${matchId}. ` +
                `Since: ${since}. ` +
                `Historical balls: ${historicalBalls.length}. ` +
                `Subscribers: ${getSubscriberCount(matchId)}`
            );

        } catch (error) {
            console.error(
                "WebSocket connection error:",
                error.message
            );

            if (matchId) {
                unsubscribeClient(matchId, socket);
            }

            socket.close(1011, "Internal server error");
        }
    });


    const heartbeatInterval = setInterval(() => {
        for (const socket of wss.clients) {
            if (socket.readyState !== WebSocket.OPEN) {
                continue;
            }

            if (socket.isAlive === false) {
                socket.terminate();
                continue;
            }

            socket.isAlive = false;
            socket.ping();
        }
    }, 30000);

    heartbeatInterval.unref();

    wss.on("close", () => {
        clearInterval(heartbeatInterval);
    });


    console.log("WebSocket server initialized");

    return wss;
}

module.exports = { initializeWebSocket };