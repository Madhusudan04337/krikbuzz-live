
const { WebSocket } = require("ws");

const MAX_BUFFERED_BYTES = 1024 * 1024;
const MAX_PENDING_EVENTS = 1000;

const subscriptions = new Map();

function subscribeClient(matchId, socket, since = 0) {
    if (!subscriptions.has(matchId)) {
        subscriptions.set(matchId, new Map());
    }

    subscriptions.get(matchId).set(socket, {
        replaying: true,
        lastSeq: since,
        pending: []
    });
}

function unsubscribeClient(matchId, socket) {
    const clients = subscriptions.get(matchId);

    if (!clients) return;

    clients.delete(socket);

    if (clients.size === 0) {
        subscriptions.delete(matchId);
    }
}

function sendEvent(socket, event) {
    if (socket.readyState !== WebSocket.OPEN) {
        return false;
    }

    const payload = JSON.stringify(event);

    if (
        socket.bufferedAmount +
        Buffer.byteLength(payload) >
        MAX_BUFFERED_BYTES
    ) {
        console.warn(
            "Disconnecting slow WebSocket client"
        );

        socket.terminate();
        return false;
    }

    socket.send(payload, (error) => {
        if (error) {
            console.error("Send error:", error.message);
            socket.terminate();
        }
    });

    return true;
}

function sendBall(socket, state, event) {
    if (event.seq <= state.lastSeq) {
        return true;
    }

    if (!sendEvent(socket, event)) {
        return false;
    }

    state.lastSeq = event.seq;
    return true;
}

function broadcastToMatch(matchId, event) {
    const clients = subscriptions.get(matchId);

    if (!clients) return;

    for (const [socket, state] of clients) {
        if (socket.readyState !== WebSocket.OPEN) {
            continue;
        }

        if (event.type !== "ball") {
            sendEvent(socket, event);
            continue;
        }

        if (state.replaying) {
            if (
                state.pending.length >=
                MAX_PENDING_EVENTS
            ) {
                console.warn(
                    "WebSocket replay buffer limit exceeded"
                );

                state.pending = [];
                socket.terminate();
                continue;
            }

            state.pending.push(event);
        } else {
            sendBall(socket, state, event);
        }
    }
}

function finishReplay(matchId, socket, historicalBalls) {
    const state = subscriptions.get(matchId)?.get(socket);

    if (!state) return;

    const events = [
        ...historicalBalls,
        ...state.pending
    ].sort((a, b) => a.seq - b.seq);

    for (const event of events) {
        if (!sendBall(socket, state, event)) {
            state.pending = [];
            return;
        }
    }

    state.pending = [];
    state.replaying = false;
}

function getSubscriberCount(matchId) {
    const clients = subscriptions.get(matchId);
    if (!clients) return 0;

    let count = 0;
    for (const socket of clients.keys()) {
        if (socket.readyState === WebSocket.OPEN) {
            count++;
        }
    }
    return count;
}

module.exports = {
    subscribeClient,
    unsubscribeClient,
    broadcastToMatch,
    finishReplay,
    getSubscriberCount
};
