export default function Scoreboard({ match }) {
  if (!match || !match.scoreboard) {
    return <p>No match data available.</p>;
  }

  const {
    teamA,
    teamB,
    status,
    currentInnings,
    battingTeam,
    bowlingTeam,
    scoreboard,
    lastSeq,
    target,
    inningsCompleted,
  } = match;

  const { runs, wickets, overs, runRate, extras, legalBalls } = scoreboard;

  const matchNumber = Math.ceil(currentInnings / 2);
  const inningsNumber = currentInnings % 2 === 0 ? 2 : 1;

  const ballsRemaining = inningsCompleted ? 0 : Math.max(0, 120 - legalBalls);

  const runsRequired = target == null ? null : Math.max(0, target - runs);

  const requiredRunRate =
    runsRequired !== null && ballsRemaining > 0
      ? Number(((runsRequired * 6) / ballsRemaining).toFixed(2))
      : null;

  {
    target != null && (
      <div>
        <p>Target: {target}</p>
        <p>Runs Required: {runsRequired}</p>
        <p>Balls Remaining: {ballsRemaining}</p>

        {requiredRunRate !== null && (
          <p>Required Run Rate: {requiredRunRate}</p>
        )}
      </div>
    );
  }

  return (
    <section aria-label="Match scoreboard">
      <h2>
        {teamA} vs {teamB}
      </h2>

      <p>Status: {status.toUpperCase()}</p>

      <p>
        Demo Match {matchNumber} | Innings {inningsNumber}
      </p>

      <h3>{battingTeam}</h3>

      <h1>
        {runs}/{wickets}
      </h1>

      <p>Overs: {overs} / 20</p>
      <p>Run Rate: {runRate}</p>
      <p>Extras: {extras}</p>
      <p>Legal Balls: {legalBalls}</p>
      <p>Bowling Team: {bowlingTeam}</p>
      <p>Last Sequence: {lastSeq}</p>
    </section>
  );
}
