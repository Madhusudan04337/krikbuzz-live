export function groupReplayOvers(balls = []) {
  const groups = new Map();

  for (const [index, ball] of balls.entries()) {
    const over = Number(ball.over_number);

    if (!groups.has(over)) {
      groups.set(over, { over, runs: 0, wickets: 0, legalBalls: 0, deliveries: [] });
    }

    const group = groups.get(over);
    group.runs += Number(ball.batter_runs) + Number(ball.extra_runs);
    if (ball.is_wicket) group.wickets += 1;
    if (ball.is_legal) group.legalBalls += 1;
    group.deliveries.push({ ball, index });
  }

  return [...groups.values()].sort((a, b) => a.over - b.over);
}

export function describeReplayDelivery(ball) {
  const runs = Number(ball.batter_runs) + Number(ball.extra_runs);
  const result = ball.is_wicket
    ? 'Wicket'
    : !ball.is_legal
      ? ball.extra_type === 'wide'
        ? 'Wide'
        : ball.extra_type === 'no_ball'
          ? 'No-ball'
          : 'Extra delivery'
      : runs === 0
        ? 'Dot ball'
        : `${runs} ${runs === 1 ? 'run' : 'runs'}`;

  // Sequence identifies even repeated delivery numbers caused by extras.
  return `Ball ${ball.ball_number} · ${result} · #${ball.seq}`;
}
