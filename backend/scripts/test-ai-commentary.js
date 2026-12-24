require("dotenv").config();

const assert = require("node:assert/strict");

const {
    generateCommentary
} = require("../src/services/ai/commentary.service");

const baseEvent = {
    battingTeam: "India",
    innings: 1,
    over_number: 4,
    ball_number: 2,
    batter_runs: 0,
    extra_runs: 0,
    extra_type: null,
    is_wicket: false,
    is_legal: true
};

const cases = [
    {
        name: "Dot ball",
        event: { ...baseEvent }
    },
    {
        name: "Boundary",
        event: {
            ...baseEvent,
            batter_runs: 4
        }
    },
    {
        name: "Six",
        event: {
            ...baseEvent,
            batter_runs: 6
        }
    },
    {
        name: "Wicket",
        event: {
            ...baseEvent,
            is_wicket: true
        }
    },
    {
        name: "Wide",
        event: {
            ...baseEvent,
            extra_runs: 1,
            extra_type: "wide",
            is_legal: false
        }
    },
    {
        name: "No-ball",
        event: {
            ...baseEvent,
            extra_runs: 1,
            extra_type: "no_ball",
            is_legal: false
        }
    }
];

async function runTests() {
    let passed = 0;

    for (const test of cases) {
        const start = Date.now();

        const commentary =
            await generateCommentary(test.event);

        assert.ok(commentary.length > 0);

        assert.ok(
            commentary.split(/\s+/).length <= 25
        );

        console.log(`\nDelivery: ${test.name}`);
        console.log(`Commentary: ${commentary}`);
        console.log(`Duration: ${Date.now() - start} ms`);
        console.log("PASS");

        passed++;
    }

    console.log(`\nPassed: ${passed}/${cases.length}`);
    console.log("--- AI COMMENTARY TEST PASSED ---");
}

runTests().catch(error => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
});