function generateFallbackCommentary(event) {
    const team = event.battingTeam;

    if (event.is_wicket) {
        return `${team} loses a wicket.`;
    }

    if (event.extra_type === "wide") {
        return `Wide ball! ${event.extra_runs} extra run(s) added.`;
    }

    if (event.extra_type === "no_ball") {
        return `No-ball! ${event.extra_runs} extra run(s) added.`;
    }

    if (event.extra_runs > 0) {
        return `${event.extra_runs} extra run(s) added.`;
    }

    switch (event.batter_runs) {
        case 0:
            return "Dot ball. No runs added.";

        case 1:
            return `${team} adds a single.`;

        case 2:
            return `Two runs for ${team}.`;

        case 3:
            return `Three runs for ${team}.`;

        case 4:
            return `Four runs for ${team}!`;

        case 6:
            return `Six runs for ${team}!`;

        default:
            return `${event.batter_runs} runs added.`;
    }
}

module.exports = {
    generateFallbackCommentary
};