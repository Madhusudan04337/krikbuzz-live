const { WebSocket } = require("ws");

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

    socket.send(JSON.stringify(event), (error) => {
        if (error) {
            console.error("Send error:", error.message);
            socket.terminate();
        }
    });

    return true;
}

function sendBall(socket, state, event) {
    if (event.seq <= state.lastSeq) {
        return;
    }

    if (sendEvent(socket, event)) {
        state.lastSeq = event.seq;
    }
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
        sendBall(socket, state, event);
    }

    state.pending = [];
    state.replaying = false;
}

function getSubscriberCount(matchId) {
    return subscriptions.get(matchId)?.size || 0;
}

module.exports = {
    subscribeClient,
    unsubscribeClient,
    broadcastToMatch,
    finishReplay,
    getSubscriberCount
};