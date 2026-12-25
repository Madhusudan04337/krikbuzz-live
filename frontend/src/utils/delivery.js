export function getDeliveryDisplay(ball) {
  const runs = ball.batter_runs + ball.extra_runs;

  if (ball.is_wicket) {
    return {
      label: 'W',
      type: 'wicket',
      description: 'Wicket',
    };
  }

  if (ball.extra_type === 'wide') {
    return {
      label: 'Wd',
      type: 'extra',
      description: `Wide, ${runs} extra runs`,
    };
  }

  if (ball.extra_type === 'no_ball') {
    return {
      label: 'Nb',
      type: 'extra',
      description: `No-ball, ${runs} total runs`,
    };
  }

  if (ball.batter_runs === 6) {
    return {
      label: '6',
      type: 'six',
      description: 'Six runs',
    };
  }

  if (ball.batter_runs === 4) {
    return {
      label: '4',
      type: 'four',
      description: 'Four runs',
    };
  }

  return {
    label: String(runs),
    type: runs === 0 ? 'dot' : 'normal',
    description: runs === 0
      ? 'Dot ball'
      : `${runs} runs`,
  };
}