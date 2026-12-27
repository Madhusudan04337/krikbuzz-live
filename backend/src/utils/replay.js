const {
    calculateOvers,
    calculateRunRate,
    isInningsComplete
} = require("../simulator/scoring");

const MAX_REPLAY_DELIVERIES = 500;

function parseReplayQuery(query) {
    const { innings, until } = query;

    if (
        typeof innings !== "string" ||
        !/^\d+$/.test(innings) ||
        typeof until !== "string" ||
        !/^\d+$/.test(until)
    ) {
        return null;
    }

    const inningsNumber = Number(innings);
    const untilSeq = Number(until);

    if (
        !Number.isSafeInteger(inningsNumber) ||
        inningsNumber < 1 ||
        inningsNumber > 2147483647 ||
        !Number.isSafeInteger(untilSeq) ||
        untilSeq < 0
    ) {
        return null;
    }

    return { inningsNumber, untilSeq };
}

function buildReplay(matchId, rows) {
    if (rows.length === 0) return null;

    const first = rows[0];
    const target = first.target == null ? null : Number(first.target);
    const deliveries = rows.filter(row => row.seq != null);
    const truncated = deliveries.length > MAX_REPLAY_DELIVERIES;

    let runs = 0;
    let wickets = 0;
    let extras = 0;
    let legalBalls = 0;

    const balls = deliveries.slice(0, MAX_REPLAY_DELIVERIES).map(row => {
        const {
            snapshot_seq,
            batting_team,
            bowling_team,
            target: storedTarget,
            ...delivery
        } = row;

        runs += Number(delivery.batter_runs) + Number(delivery.extra_runs);
        extras += Number(delivery.extra_runs);
        if (delivery.is_wicket) wickets++;
        if (delivery.is_legal) legalBalls++;

        const scoreboard = {
            runs, wickets, extras, legalBalls,
            overs: calculateOvers(legalBalls),
            runRate: calculateRunRate(runs, legalBalls)
        };

        return {
            ...delivery,
            type: "ball",
            seq: Number(delivery.seq),
            innings: Number(delivery.innings),
            battingTeam: batting_team,
            scoreboard,
            target,
            inningsCompleted: isInningsComplete(scoreboard, target)
        };
    });

    return {
        matchId,
        innings: Number(first.innings),
        battingTeam: first.batting_team,
        bowlingTeam: first.bowling_team,
        snapshotSeq: Number(first.snapshot_seq),
        target,
        truncated,
        balls
    };
}

module.exports = { MAX_REPLAY_DELIVERIES, parseReplayQuery, buildReplay };
