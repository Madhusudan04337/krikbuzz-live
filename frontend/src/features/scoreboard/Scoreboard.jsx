import {
  Radio,
  Activity,
  Target,
  TrendingUp,
  Clock3,
} from 'lucide-react';

import BallBadge from '../../components/BallBadge';
import './scoreboard.css';

const TEAM_FLAGS = {
  India: '🇮🇳',
  Australia: '🇦🇺',
};

export default function Scoreboard({ match, balls = [] }) {
  if (!match || !match.scoreboard) {
    return (
      <div className="panel state-panel">
        <p>No match data available.</p>
      </div>
    );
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

  const {
    runs,
    wickets,
    overs,
    runRate,
    extras,
    legalBalls,
  } = scoreboard;

  const matchNumber = Math.ceil(currentInnings / 2);
  const inningsNumber = currentInnings % 2 === 0 ? 2 : 1;

  const ballsRemaining = inningsCompleted
    ? 0
    : Math.max(0, 120 - legalBalls);

  const runsRequired = target == null
    ? null
    : Math.max(0, target - runs);

  const requiredRunRate =
    runsRequired !== null && ballsRemaining > 0
      ? Number(
          ((runsRequired * 6) / ballsRemaining).toFixed(2)
        )
      : null;

  const progress = Math.min(
    100,
    (legalBalls / 120) * 100
  );

  const recentBalls = [...balls]
    .filter(ball => ball.innings === currentInnings)
    .sort((a, b) => a.seq - b.seq)
    .slice(-6);

  return (
    <section
      className="panel scoreboard"
      aria-label="Match scoreboard"
    >
      <div className="scoreboard-header">
        <div className="scoreboard-status">
          <span className={`status-badge scoreboard-live ${status === 'live' ? 'is-live' : ''}`}>
            <Radio size={14} aria-hidden="true" />
            Live · simulated
          </span>

          <span className="match-format">T20</span>
        </div>

        <span className="match-reference">
          Demo Match {matchNumber}
        </span>
      </div>

      <div className="match-heading">
        <h2>{teamA} vs {teamB}</h2>

        <p>
          {inningsNumber === 1
            ? 'First innings'
            : 'Second innings'}
        </p>
      </div>

      <div className="scoreboard-teams">
        <div className="batting-team">
          <span className="team-label">Batting</span>

          <div className="team-name">
            <span className="team-flag" aria-hidden="true">
              {TEAM_FLAGS[battingTeam] || '🏏'}
            </span>

            <h3>{battingTeam}</h3>
          </div>

          <div className="live-score">
            {runs}
            <span>/{wickets}</span>
          </div>

          <p className="overs-display">
            {overs} / 20 overs
          </p>
        </div>

        <div className="versus-label">VS</div>

        <div className="bowling-team">
          <span className="team-label">Bowling</span>

          <div className="team-name">
            <span className="team-flag" aria-hidden="true">
              {TEAM_FLAGS[bowlingTeam] || '🏏'}
            </span>

            <h3>{bowlingTeam}</h3>
          </div>

          <span className="bowling-caption">
            {inningsCompleted
              ? 'Innings completed'
              : 'In the field'}
          </span>
        </div>
      </div>

      <div className="overs-progress">
        <div className="progress-label">
          <span>Innings progress</span>
          <span>{legalBalls} / 120 legal balls</span>
        </div>

        <div
          className="overs-track"
          role="progressbar"
          aria-label="Innings legal deliveries"
          aria-valuemin={0}
          aria-valuemax={120}
          aria-valuenow={legalBalls}
        >
          <div
            className="overs-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="scoreboard-stats">
        <div className="score-stat">
          <span>
            <TrendingUp size={15} aria-hidden="true" />
            Run rate
          </span>

          <strong>{runRate.toFixed(2)}</strong>
        </div>

        <div className="score-stat">
          <span>
            <Activity size={15} aria-hidden="true" />
            Extras
          </span>

          <strong>{extras}</strong>
        </div>

        <div className="score-stat">
          <span>
            {target != null ? (
              <Target size={15} aria-hidden="true" />
            ) : (
              <Clock3 size={15} aria-hidden="true" />
            )}

            {target != null ? 'Target' : 'Balls left'}
          </span>

          <strong>
            {target != null ? target : ballsRemaining}
          </strong>
        </div>
      </div>

      {target != null && (
        <div className="chase-panel">
          <div className="chase-message">
            <Target size={20} aria-hidden="true" />

            <strong>
              {runsRequired === 0
                ? `${battingTeam} reached the target!`
                : inningsCompleted
                  ? `${battingTeam} finished ${runsRequired} runs short of the target.`
                  : `${battingTeam} needs ${runsRequired} runs from ${ballsRemaining} balls.`}
            </strong>
          </div>

          <div className="chase-stats">
            <div>
              <span>Runs required</span>
              <strong>{runsRequired}</strong>
            </div>

            <div>
              <span>Balls remaining</span>
              <strong>{ballsRemaining}</strong>
            </div>

            <div>
              <span>Required RR</span>

              <strong>
                {requiredRunRate == null
                  ? '—'
                  : requiredRunRate.toFixed(2)}
              </strong>
            </div>
          </div>
        </div>
      )}

      <div className="recent-deliveries">
        <span>Recent deliveries</span>

        <div className="recent-ball-list">
          {recentBalls.length ? (
            recentBalls.map(ball => (
              <BallBadge key={ball.seq} ball={ball} />
            ))
          ) : (
            <small>Waiting for deliveries...</small>
          )}
        </div>
      </div>

      <div className="scoreboard-footer">
        <span>Simulated live match</span>
        <span>Sequence #{lastSeq}</span>
      </div>
    </section>
  );
}