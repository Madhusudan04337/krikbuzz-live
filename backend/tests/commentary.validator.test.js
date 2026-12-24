const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    validateCommentary
} = require("../src/utils/commentary.validator");

function createFacts(overrides = {}) {
    return {
        battingTeam: "India",
        innings: 1,
        overNumber: 5,
        ballNumber: 3,
        batterRuns: 0,
        extraRuns: 0,
        extraType: null,
        isWicket: false,
        isLegal: true,
        ...overrides
    };
}

const cases = [
    [
        "Accepts a valid dot ball",
        "Dot ball. No runs added.",
        {},
        true
    ],
    [
        "Accepts a single",
        "India adds a single.",
        { batterRuns: 1 },
        true
    ],
    [
        "Accepts two runs",
        "Two runs for India.",
        { batterRuns: 2 },
        true
    ],
    [
        "Accepts three runs",
        "Three runs added.",
        { batterRuns: 3 },
        true
    ],
    [
        "Accepts four runs",
        "Four runs for India!",
        { batterRuns: 4 },
        true
    ],
    [
        "Accepts six runs",
        "Six runs for India!",
        { batterRuns: 6 },
        true
    ],
    [
        "Accepts a wicket",
        "India loses a wicket.",
        { isWicket: true },
        true
    ],
    [
        "Accepts a wide",
        "A wide adds one extra run.",
        {
            extraRuns: 1,
            extraType: "wide",
            isLegal: false
        },
        true
    ],
    [
        "Accepts a no-ball",
        "A no-ball adds one extra run.",
        {
            extraRuns: 1,
            extraType: "no_ball",
            isLegal: false
        },
        true
    ],
    [
        "Rejects incorrect run count",
        "Two runs for India.",
        { batterRuns: 4 },
        false
    ],
    [
        "Rejects an invented six",
        "Massive six!",
        {},
        false
    ],
    [
        "Rejects an invented four",
        "A brilliant four!",
        { batterRuns: 1 },
        false
    ],
    [
        "Rejects an invented wicket",
        "India loses a wicket.",
        {},
        false
    ],
    [
        "Rejects missing wicket information",
        "No runs added.",
        { isWicket: true },
        false
    ],
    [
        "Rejects invented dismissal type",
        "The batter is bowled.",
        { isWicket: true },
        false
    ],
    [
        "Rejects invented player score",
        "The batter is dismissed for a duck.",
        { isWicket: true },
        false
    ],
    [
        "Rejects an invented shot",
        "Four runs from a cover drive.",
        { batterRuns: 4 },
        false
    ],
    [
        "Rejects incorrect extra type",
        "A wide adds one extra run.",
        {
            extraRuns: 1,
            extraType: "no_ball",
            isLegal: false
        },
        false
    ],
    [
        "Rejects incorrect over number",
        "No runs added in over 7.",
        {},
        false
    ],
    [
        "Rejects premature over completion",
        "A dot ball completes the over.",
        { ballNumber: 3 },
        false
    ],
    [
        "Accepts correct over completion",
        "A dot ball completes the over.",
        { ballNumber: 6 },
        true
    ],
    [
        "Rejects empty commentary",
        "",
        {},
        false
    ],
    [
        "Rejects invalid commentary type",
        null,
        {},
        false
    ],
    [
        "Rejects commentary exceeding word limit",
        "word ".repeat(21),
        {},
        false
    ]
];

for (const [name, commentary, overrides, expected]
    of cases) {

    test(name, () => {
        assert.equal(
            validateCommentary(
                commentary,
                createFacts(overrides)
            ),
            expected
        );
    });
}