export const MAX_CHAT_MESSAGES = 100;

export function mergeChatMessages(existing, incoming) {
    const messages = new Map();

    for (const message of [...existing, ...incoming]) {
        messages.set(String(message.id), message);
    }

    return [...messages.values()]
        .sort((a, b) => {
            const first = BigInt(a.id);
            const second = BigInt(b.id);

            if (first < second) return -1;
            if (first > second) return 1;
            return 0;
        })
        .slice(-MAX_CHAT_MESSAGES);
}