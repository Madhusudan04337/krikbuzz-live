import {
  Trophy,
  Medal,
  UsersRound,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

import './leaderboard.css';

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase();
}

export default function Leaderboard({ leaderboard = [] }) {
  const { user } = useAuth();

  return (
    <section
      className="panel leaderboard-panel"
      aria-label="Prediction leaderboard"
    >
      <div className="leaderboard-header">
        <h2 className="panel-title">
          <Trophy size={20} aria-hidden="true" />
          Live Leaderboard
        </h2>

        <span className="leaderboard-count">
          <UsersRound size={14} aria-hidden="true" />
          {leaderboard.length} fans
        </span>
      </div>

      <p className="leaderboard-subtitle">
        Top performers based on settled predictions.
      </p>

      {leaderboard.length === 0 ? (
        <div className="leaderboard-empty">
          <Trophy size={34} aria-hidden="true" />
          <h3>Be the first on the leaderboard</h3>

          <p>
            Points will appear after predictions are settled.
          </p>
        </div>
      ) : (
        <div
          className="leaderboard-list"
          role="region"
          aria-label="Ranked fans"
          tabIndex={0}
        >
          {leaderboard.map(player => {
            const isCurrentUser =
              player.userId === user?.id;

            return (
              <article
                key={player.userId}
                className={`leaderboard-player ${
                  isCurrentUser ? 'current-player' : ''
                }`}
              >
                <div
                  className={`player-rank rank-${player.rank}`}
                  aria-label={`Rank ${player.rank}`}
                >
                  {player.rank <= 3 ? (
                    <Medal size={23} aria-hidden="true" />
                  ) : (
                    player.rank
                  )}
                </div>

                <div
                  className="player-avatar"
                  aria-hidden="true"
                >
                  {getInitials(player.name)}
                </div>

                <div className="player-details">
                  <div className="player-name">
                    <strong>{player.name}</strong>

                    {isCurrentUser && (
                      <span className="you-label">YOU</span>
                    )}
                  </div>

                  <div className="player-stats">
                    <span>
                      {player.totalPredictions} predictions
                    </span>

                    <span className="correct-stat">
                      {player.correctPredictions} correct
                    </span>

                    <span>
                      {player.adjacentPredictions} adjacent
                    </span>
                  </div>
                </div>

                <div className="player-points">
                  <strong>{player.points}</strong>
                  <span>PTS</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}