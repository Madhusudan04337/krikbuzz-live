const {
    createChatMessage,
    findRecentChatMessages
} = require("../repositories/chat.repository");

const {
    findMatchById
} = require("../repositories/match.repository");

const {
    broadcastToMatch
} = require("../websocket/ws.hub");

const {
    moderateMessage
} = require("./ai/moderation.service");

class ChatError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

async function sendChatMessage(matchId, user, text) {
    const match = await findMatchById(matchId);

    if (!match) {
        throw new ChatError("Match not found", 404);
    }

    // AI moderation before database persistence
    let moderation;

    try {
        moderation = await moderateMessage(text);
    } catch (error) {
        console.error(
            "AI moderation unavailable:",
            error.message
        );

        throw new ChatError(
            "Chat moderation temporarily unavailable. Please try again.",
            503
        );
    }

    if (!moderation.allowed) {
        throw new ChatError(
            "Message rejected by content moderation",
            422
        );
    }

    // Persist only approved messages
    const message = await createChatMessage(
        matchId,
        user.id,
        text
    );

    const chatMessage = {
        id: message.id,
        matchId: message.match_id,
        userId: message.user_id,
        name: user.name,
        text: message.text,
        createdAt: message.created_at
    };

    // Broadcast only persisted messages
    try {
        broadcastToMatch(matchId, {
            type: "chat",
            matchId,
            message: chatMessage
        });
    } catch (error) {
        console.error(
            "Chat broadcast error:",
            error.message
        );
    }

    return chatMessage;
}

async function getChatHistory(matchId) {
    const match = await findMatchById(matchId);

    if (!match) {
        throw new ChatError("Match not found", 404);
    }

    const messages = await findRecentChatMessages(
        matchId,
        100
    );

    return messages.map(message => ({
        id: message.id,
        matchId: message.match_id,
        userId: message.user_id,
        name: message.name,
        text: message.text,
        createdAt: message.created_at
    }));
}

module.exports = {
    sendChatMessage,
    getChatHistory,
    ChatError
};