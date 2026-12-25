export const PREDICTION_BUCKETS = [
  '0-5',
  '6-10',
  '11+',
];

export function getNextPredictionOver(match, balls = []) {
  if (!match?.scoreboard || match.inningsCompleted) {
    return null;
  }

  const currentOver = Math.floor(
    match.scoreboard.legalBalls / 6
  );

  const latestBall = [...balls]
    .filter(
      ball => ball.innings === match.currentInnings
    )
    .sort((a, b) => b.seq - a.seq)[0];

  const lastOverNumber =
    match.lastOverNumber ??
    latestBall?.over_number ??
    null;

  const nextOver =
    lastOverNumber === currentOver
      ? currentOver + 1
      : currentOver;

  return nextOver >= 20 ? null : nextOver;
}