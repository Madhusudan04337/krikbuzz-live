const RUN_WORDS = {
    zero: 0,
    no: 0,
    one: 1,
    single: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6
};

function validateCommentary(commentary, facts) {
    if (typeof commentary !== "string") {
        return false;
    }

    const text = commentary
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

    if (!text || text.split(/\s+/).length > 20) {
        return false;
    }

    const unsupportedDetails =
        /\b(duck|bowled|caught|lbw|stumped|run[- ]out|yorker|bouncer|cover drive|pull shot|sweep shot|crowd|spectators|century|half-century|hat[- ]trick)\b/;

    if (unsupportedDetails.test(text)) {
        return false;
    }

    const mentionsWicket =
        /\b(wicket|dismissed|dismissal|out)\b/.test(text);

    const mentionsWide =
        /\bwide(s)?\b/.test(text);

    const mentionsNoBall =
        /\bno[- ]ball(s)?\b/.test(text);

    const mentionsDot =
        /\bdot ball\b|\bno runs\b|\bzero runs\b/.test(text);

    if (mentionsWicket !== facts.isWicket) {
        return false;
    }

    if (mentionsWide !== (facts.extraType === "wide")) {
        return false;
    }

    if (mentionsNoBall !== (facts.extraType === "no_ball")) {
        return false;
    }

    if (
        mentionsDot &&
        (
            facts.batterRuns !== 0 ||
            facts.extraRuns !== 0 ||
            !facts.isLegal
        )
    ) {
        return false;
    }

    if (
        /\bboundary\b/.test(text) &&
        ![4, 6].includes(facts.batterRuns)
    ) {
        return false;
    }

    const runPattern =
        /\b(zero|no|one|two|three|four|five|six|\d+)\s+(extra\s+)?runs?\b/g;

    for (const match of text.matchAll(runPattern)) {
        const value = match[1];

        const count = /^\d+$/.test(value)
            ? Number(value)
            : RUN_WORDS[value];

        const expected = match[2]
            ? facts.extraRuns
            : facts.batterRuns + facts.extraRuns;

        if (count !== expected) {
            return false;
        }
    }

    if (
        /\bsingle\b/.test(text) &&
        facts.batterRuns !== 1
    ) {
        return false;
    }

    if (
        /\bdouble\b/.test(text) &&
        facts.batterRuns !== 2
    ) {
        return false;
    }

    if (
        /\btriple\b/.test(text) &&
        facts.batterRuns !== 3
    ) {
        return false;
    }

    const overPattern = /\bover\s+(\d+)\b/g;

    for (const match of text.matchAll(overPattern)) {
        if (Number(match[1]) !== facts.overNumber) {
            return false;
        }
    }

    if (
        /\b(finishes?|ends?|completes?|to finish)\b/.test(text) &&
        (!facts.isLegal || facts.ballNumber !== 6)
    ) {
        return false;
    }

    if (
        /\bsix(es)?\b/.test(text) &&
        facts.batterRuns !== 6
    ) {
        return false;
    }

    if (
        /\bfour(s)?\b/.test(text) &&
        facts.batterRuns !== 4
    ) {
        return false;
    }

    return true;
}

module.exports = {
    validateCommentary
};