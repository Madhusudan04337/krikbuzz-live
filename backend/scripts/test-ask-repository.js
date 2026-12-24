require("dotenv").config();

const assert = require("node:assert/strict");

const pool = require("../src/config/db");

const {
    getMatchFacts,
    getLastBall,
    getLastCompletedOver
} = require("../src/repositories/ask.repository");

async function runTests() {
    const facts = await getMatchFacts("demo");

    assert.ok(facts);

    console.log("\n--- MATCH FACTS ---");
    console.table(facts);

    assert.equal(facts.match_id, "demo");

    assert.ok(Number(facts.runs) >= 0);

    assert.ok(Number(facts.wickets) >= 0);

    assert.ok(Number(facts.wickets) <= 10);

    assert.ok(Number(facts.legal_balls) <= 120);

    console.log("Match facts: PASS");

    const lastBall = await getLastBall(
        facts.innings_id,
        facts.last_seq
    );

    console.log("\n--- LAST BALL ---");
    console.table(lastBall ? [lastBall] : []);

    if (lastBall) {
        assert.ok(
            Number(lastBall.seq) <=
            Number(facts.last_seq)
        );
    }

    console.log("Last ball retrieval: PASS");

    const lastOver =
        await getLastCompletedOver(
            facts.innings_id,
            facts.last_seq
        );

    console.log("\n--- LAST COMPLETED OVER ---");
    console.table(lastOver ? [lastOver] : []);

    if (lastOver) {
        assert.equal(
            Number(lastOver.legal_balls),
            6
        );
    }

    console.log("Last completed over: PASS");

    if (facts.current_innings % 2 === 0) {
        assert.ok(Number(facts.target) > 0);
    } else {
        assert.equal(facts.target, null);
    }

    console.log("Target calculation: PASS");

    const unknownMatch =
        await getMatchFacts("unknown-match");

    assert.equal(unknownMatch, null);

    console.log("Unknown match handling: PASS");

    console.log(
        "\n--- ASK REPOSITORY TEST PASSED ---"
    );
}

runTests()
    .catch(error => {
        console.error("FAIL:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await pool.end();
    });