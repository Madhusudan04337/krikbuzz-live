const outcomes = [
    { type: "dot", weight: 28, runs: 0 },
    { type: "single", weight: 30, runs: 1 },
    { type: "double", weight: 12, runs: 2 },
    { type: "triple", weight: 2, runs: 3 },
    { type: "four", weight: 12, runs: 4 },
    { type: "six", weight: 6, runs: 6 },
    { type: "wicket", weight: 5, runs: 0 },
    { type: "wide", weight: 3, runs: 0 },
    { type: "no_ball", weight: 2, runs: 0 }
];

function generateBall(random = Math.random) {
    let value = random() * 100;

    for (const outcome of outcomes) {
        value -= outcome.weight;

        if (value < 0) {
            const isExtra =
                outcome.type === "wide" ||
                outcome.type === "no_ball";

            return {
                batter_runs: outcome.runs,
                extra_runs: isExtra ? 1 : 0,
                extra_type: isExtra ? outcome.type : null,
                is_wicket: outcome.type === "wicket",
                is_legal: !isExtra
            };
        }
    }

    throw new Error("Invalid random value");
}

module.exports = { generateBall };