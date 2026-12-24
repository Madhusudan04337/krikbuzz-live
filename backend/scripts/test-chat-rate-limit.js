const assert = require("node:assert/strict");

const BASE_URL = "http://127.0.0.1:5000";
const FAN_TOKEN = process.env.FAN_TOKEN;

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

async function sendMessage(text) {
    const response = await fetch(
        `${BASE_URL}/api/matches/demo/chat`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${FAN_TOKEN}`
            },
            body: JSON.stringify({ text })
        }
    );

    return {
        status: response.status,
        retryAfter: response.headers.get("Retry-After"),
        body: await response.json()
    };
}

async function runTests() {
    assert.ok(FAN_TOKEN, "FAN_TOKEN is required");

    console.log("Waiting for a clean rate-limit window...");
    await sleep(10_500);

    console.log("\n--- Sequential Request Test ---");

    for (let i = 1; i <= 5; i++) {
        const result = await sendMessage(
            `Rate limit test message ${i}`
        );

        assert.equal(result.status, 201);

        console.log(`PASS: Message ${i} accepted`);
    }

    const blocked = await sendMessage(
        "Rate limit test blocked message"
    );

    assert.equal(blocked.status, 429);

    console.log("PASS: Sixth message rejected");

    assert.ok(blocked.retryAfter !== null);

    const retryAfter = Number(blocked.retryAfter);

    assert.ok(
        Number.isInteger(retryAfter) &&
        retryAfter >= 1 &&
        retryAfter <= 10
    );

    console.log(
        `PASS: Retry-After header = ${retryAfter}s`
    );

    console.log("\nWaiting for rate-limit recovery...");
    await sleep(10_500);

    const recovered = await sendMessage(
        "Rate limit recovery test"
    );

    assert.equal(recovered.status, 201);

    console.log("PASS: Rate limit recovered");

    console.log("\nWaiting for a clean concurrent window...");
    await sleep(10_500);

    console.log("\n--- Concurrent Request Test ---");

    const results = await Promise.all(
        Array.from({ length: 10 }, (_, index) =>
            sendMessage(
                `Concurrent chat test ${index + 1}`
            )
        )
    );

    const accepted = results.filter(
        result => result.status === 201
    ).length;

    const rejected = results.filter(
        result => result.status === 429
    ).length;

    assert.equal(accepted, 5);
    assert.equal(rejected, 5);

    console.log(`Accepted requests: ${accepted}`);
    console.log(`Rejected requests: ${rejected}`);

    console.log("PASS: Concurrent rate limiting");

    console.log(
        "\n--- CHAT RATE LIMIT TEST PASSED ---"
    );
}

runTests().catch(error => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
});