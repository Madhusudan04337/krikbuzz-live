const {
    sendChatMessage,
    getChatHistory,
    ChatError
} = require("../services/chat.service");

async function createChat(req, res) {
    try {
        const { text } = req.body ?? {};

        if (
            typeof text !== "string" ||
            text.trim().length === 0 ||
            text.trim().length > 500
        ) {
            return res.status(400).json({
                error: "Message must contain 1 to 500 characters"
            });
        }

        const message = await sendChatMessage(
            req.params.id,
            req.user,
            text.trim()
        );

        return res.status(201).json({
            message
        });

    } catch (error) {
        if (error instanceof ChatError) {
            return res.status(error.statusCode).json({
                error: error.message
            });
        }

        console.error("Chat error:", error.message);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

async function listChatMessages(req, res) {
    try {
        const messages = await getChatHistory(
            req.params.id
        );

        return res.status(200).json({
            messages
        });

    } catch (error) {
        if (error instanceof ChatError) {
            return res.status(error.statusCode).json({
                error: error.message
            });
        }

        console.error(
            "Chat history error:",
            error.message
        );

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

module.exports = {
    createChat,
    listChatMessages
};