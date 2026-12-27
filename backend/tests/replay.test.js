const test = require("node:test");
const assert = require("node:assert/strict");

const {
    MAX_REPLAY_DELIVERIES,
    parseReplayQuery,
    buildReplay
} = require("../src/utils/replay");

const row = (seq, overrides = {}) => ({
    seq: String(seq),
    innings: 5,
    batting_team: "India",
    bowling_team: "Australia",
    snapshot_seq: "200",
    target: null,
    batter_runs: 0,
    extra_runs: 0,
    is_legal: true,
    is_wicket: false,
    ...overrides
});

test("Accepts valid replay query including zero sequence", () => {
    assert.deepEqual(parseReplayQuery({ innings: "5", until: "0" }), {
        inningsNumber: 5, untilSeq: 0
    });
});

test("Rejects invalid replay query and unsafe numeric values", () => {
    for (const query of [
        {}, { innings: "0", until: "0" },
        { innings: "2147483648", until: "0" },
        { innings: ["5"], until: "12" },
        { innings: "5", until: "-1" },
        { innings: "5", until: "1e2" },
        { innings: "5", until: "9007199254740992" }
    ]) {
        assert.equal(parseReplayQuery(query), null);
    }
});

test("Reconstructs every historical score with legal deliveries and extras", () => {
    const replay = buildReplay("demo", [
        row(101, { batter_runs: 4 }),
        row(102, { extra_runs: 1, is_legal: false }),
        row(103, { is_wicket: true })
    ]);

    assert.deepEqual(replay.balls.map(ball => ball.seq), [101, 102, 103]);
    assert.deepEqual(replay.balls.map(ball => ball.scoreboard), [
        { runs: 4, wickets: 0, extras: 0, legalBalls: 1, overs: "0.1", runRate: 24 },
        { runs: 5, wickets: 0, extras: 1, legalBalls: 1, overs: "0.1", runRate: 30 },
        { runs: 5, wickets: 1, extras: 1, legalBalls: 2, overs: "0.2", runRate: 15 }
    ]);
    assert.equal(replay.snapshotSeq, 200);
    assert.equal(replay.innings, 5);
    assert.equal(replay.truncated, false);
});

test("Marks a chase complete only when the target is reached", () => {
    const replay = buildReplay("demo", [
        row(101, { innings: 6, target: "5", batter_runs: 4 }),
        row(102, { innings: 6, target: "5", extra_runs: 1, is_legal: false })
    ]);
    assert.equal(replay.target, 5);
    assert.equal(replay.balls[0].inningsCompleted, false);
    assert.equal(replay.balls[1].inningsCompleted, true);
});

test("Distinguishes an unknown innings from an empty snapshot", () => {
    assert.equal(buildReplay("demo", []), null);

    const empty = buildReplay("demo", [row(0, { seq: null })]);
    assert.deepEqual(empty.balls, []);
    assert.equal(empty.innings, 5);
    assert.equal(empty.truncated, false);
});

test("Bounds exceptional innings without hiding truncation", () => {
    const rows = Array.from(
        { length: MAX_REPLAY_DELIVERIES + 1 },
        (_, i) => row(i + 1)
    );
    const replay = buildReplay("demo", rows);
    assert.equal(replay.balls.length, MAX_REPLAY_DELIVERIES);
    assert.equal(replay.truncated, true);
});
