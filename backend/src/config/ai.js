const API_BASE_URL =
    "https://generativelanguage.googleapis.com/v1beta";

const MAX_ATTEMPTS = 3;

const RETRYABLE_STATUS_CODES = new Set([
    500, 502, 503, 504
]);

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

const {
    acquireAIRequest,
    activateCooldown
} = require("../utils/aiRateLimiter");

const {
    reserveDailyAIRequest
} = require("../utils/aiDailyBudget");

async function generateContent(
    prompt,
    {
        systemInstruction,
        json = false,
        feature = "interactive",
        shouldContinue = () => true
    } = {}
) {
    const apiKey = process.env.GEMINI_API_KEY;

    const model =
        process.env.GEMINI_MODEL ||
        "gemini-3.5-flash-lite";

    const timeout = Number(
        process.env.AI_TIMEOUT_MS || 10000
    );

    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is required");
    }

    const body = {
        contents: [
            {
                role: "user",
                parts: [{ text: prompt }]
            }
        ],
        generationConfig: {
            temperature: 0.2
        }
    };

    if (systemInstruction) {
        body.systemInstruction = {
            parts: [{ text: systemInstruction }]
        };
    }

    if (json) {
        body.generationConfig.responseMimeType =
            "application/json";
    }

    for (
        let attempt = 1;
        attempt <= MAX_ATTEMPTS;
        attempt++
    ) {
        if (!shouldContinue()) {
            throw new Error("AI request no longer needed");
        }

        if (!acquireAIRequest(feature)) {
            throw new Error(
                "AI request budget exhausted. Please try again later."
            );
        }
        // Persist a reservation for every attempt, including retries.
        // Never send a provider request if quota accounting fails.
        if (!(await reserveDailyAIRequest(feature))) {
            throw new Error("Daily AI request budget exhausted");
        }

        if (!shouldContinue()) {
            throw new Error("AI request no longer needed");
        }

        const response = await fetch(
            `${API_BASE_URL}/models/${model}:generateContent`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey
                },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(timeout)
            }
        );

        if (!response.ok) {
            if (response.status === 429) {
                const retryAfter =
                    response.headers.get("Retry-After");

                const seconds = Number(retryAfter);

                if (
                    retryAfter &&
                    Number.isFinite(seconds) &&
                    seconds > 0
                ) {
                    activateCooldown(seconds * 1000);
                } else {
                    activateCooldown();
                }
            }
            const errorData = await response.json()
                .catch(() => ({}));

            const retryable =
                RETRYABLE_STATUS_CODES.has(
                    response.status
                );

            if (
                retryable &&
                attempt < MAX_ATTEMPTS
            ) {
                const delay =
                    1000 * Math.pow(2, attempt - 1);

                console.warn(
                    `[AI Retry] HTTP ${response.status}. ` +
                    `Attempt ${attempt}/${MAX_ATTEMPTS}. ` +
                    `Retrying in ${delay}ms`
                );

                await sleep(delay);

                continue;
            }

            throw new Error(
                `Gemini API HTTP ${response.status}: ${errorData.error?.message ||
                response.statusText
                }`
            );
        }

        const data = await response.json();

        const text = data.candidates?.[0]
            ?.content?.parts
            ?.filter(part => !part.thought)
            .map(part => part.text || "")
            .join("")
            .trim();

        if (!text) {
            throw new Error("Empty Gemini response");
        }

        return text;
    }
}

module.exports = {
    generateContent
};