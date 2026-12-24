require("dotenv").config();

const assert = require("node:assert/strict");

const {
    generateContent
} = require("../src/config/ai");

async function runTest() {
    console.log("Testing Gemini API connection...");

    const response = await generateContent(
        "Respond with exactly: AI connection successful"
    );

    assert.ok(response.length > 0);

    console.log("Model:", process.env.GEMINI_MODEL);
    console.log("Response:", response);

    console.log("\n--- GEMINI CONNECTION TEST PASSED ---");
}

runTest().catch(error => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
});