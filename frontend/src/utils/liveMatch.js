export const MAX_RECENT_BALLS = 20;

export function mergeBalls(existingBalls, incomingBalls) {
  const ballMap = new Map();

  for (const ball of [...existingBalls, ...incomingBalls]) {
    const previous = ballMap.get(ball.seq);

    const merged = {
      ...previous,
      ...ball,
    };

    // Never replace AI commentary with older fallback text.
    if (
      previous?.commentary_source === 'ai' &&
      ball.commentary_source !== 'ai'
    ) {
      merged.commentary = previous.commentary;
      merged.commentary_source = 'ai';
      merged.commentary_updated_at =
        previous.commentary_updated_at;
    }

    ballMap.set(ball.seq, merged);
  }

  return [...ballMap.values()]
    .sort((a, b) => a.seq - b.seq)
    .slice(-MAX_RECENT_BALLS);
}

export function applyCommentary(balls, event) {
  return balls.map((ball) =>
    ball.seq === event.seq
      ? {
          ...ball,
          commentary: event.commentary,
          commentary_source: event.commentarySource,
          commentary_updated_at: event.updatedAt,
        }
      : ball
  );
}

export function updateMatchFromBall(match, ball) {
  if (ball.seq <= match.lastSeq) {
    return match;
  }

  const battingTeam = ball.battingTeam;

  const bowlingTeam =
    battingTeam === match.teamA
      ? match.teamB
      : match.teamA;

  return {
    ...match,
    lastSeq: ball.seq,
    currentInnings: ball.innings,
    battingTeam,
    bowlingTeam,
    scoreboard: ball.scoreboard,
    target: ball.target,
    lastOverNumber: ball.over_number,
    inningsCompleted: ball.inningsCompleted,
  };
}