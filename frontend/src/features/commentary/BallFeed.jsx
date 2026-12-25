export default function BallFeed({ balls }) {
  if (!balls.length) {
    return <p>No deliveries available yet.</p>;
  }

  const recentBalls = [...balls]
    .sort((a, b) => b.seq - a.seq)
    .slice(0, 20);

  return (
    <section aria-label="Ball-by-ball commentary">
      <h2>Ball-by-Ball Commentary</h2>

      {recentBalls.map((ball) => (
        <article key={ball.seq}>
          <strong>
            Over {ball.over_number + 1},
            Ball {ball.ball_number}
          </strong>

          <p>
            {ball.is_wicket
              ? 'WICKET'
              : `${ball.batter_runs + ball.extra_runs} run(s)`}
          </p>

          {ball.extra_type && (
            <p>Extra: {ball.extra_type}</p>
          )}

          <p>
            {ball.commentary || 'Commentary unavailable'}
          </p>

          <small>
            Sequence: {ball.seq} |
            Source: {ball.commentary_source || 'Unavailable'}
          </small>

          <hr />
        </article>
      ))}
    </section>
  );
}