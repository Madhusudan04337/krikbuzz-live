const assert = require("node:assert/strict");

const BASE_URL = "http://127.0.0.1:5000";

async function runTests() {
    const loginResponse = await fetch(
        `${BASE_URL}/api/auth/login`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: "fan@example.com",
                password: "TestPass123"
            })
        }
    );

    assert.equal(loginResponse.status, 200);

    const { token } = await loginResponse.json();

    assert.ok(token);

    async function ask() {
        const response = await fetch(
            `${BASE_URL}/api/matches/demo/ask`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    question: ""
                })
            }
        );

        return {
            status: response.status,
            retryAfter: response.headers.get(
                "Retry-After"
            ),
            body: await response.json()
        };
    }

    for (let i = 1; i <= 3; i++) {
        const result = await ask();

        assert.equal(result.status, 400);

        console.log(
            `PASS: Request ${i} reached controller`
        );
    }

    const blocked = await ask();

    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.retryAfter) > 0);

    assert.equal(
        Number(blocked.retryAfter),
        blocked.body.retryAfter
    );

    console.log("PASS: Fourth request blocked");
    console.log(
        "PASS: Retry-After header:",
        blocked.retryAfter
    );

    console.log("\n--- TEST RESULTS ---");
    console.log("Passed: 5/5");
    console.log("--- ASK RATE LIMIT TEST PASSED ---");
}

runTests().catch(error => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
});