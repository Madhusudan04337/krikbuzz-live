import {
  Activity,
  Sparkles,
  Clock3,
  Radio,
} from 'lucide-react';

import BallBadge from '../../components/BallBadge';
import './commentary.css';

export default function BallFeed({ balls = [] }) {
  const recentBalls = [...balls]
    .sort((a, b) => b.seq - a.seq)
    .slice(0, 20);

  return (
    <section
      className="panel commentary-panel"
      aria-label="Ball-by-ball commentary"
    >
      <div className="commentary-header">
        <div>
          <h2 className="panel-title">
            <Activity size={20} aria-hidden="true" />
            Ball-by-Ball Commentary
          </h2>

          <p className="commentary-subtitle">
            Latest {recentBalls.length} deliveries
          </p>
        </div>

        <span className="status-badge">
          <Radio size={13} aria-hidden="true" />
          FEED
        </span>
      </div>

      {recentBalls.length === 0 ? (
        <div className="commentary-empty">
          <Clock3 size={30} aria-hidden="true" />

          <h3>Waiting for deliveries</h3>

          <p>
            Ball-by-ball updates will appear here.
          </p>
        </div>
      ) : (
        <div
          className="commentary-timeline"
          role="region"
          aria-label="Recent deliveries"
          tabIndex={0}
        >
          {recentBalls.map(ball => {
            const isAI =
              ball.commentary_source === 'ai';

            const totalRuns =
              ball.batter_runs + ball.extra_runs;

            return (
              <article
                key={ball.seq}
                className={`commentary-item ${
                  ball.is_wicket
                    ? 'commentary-wicket'
                    : ''
                }`}
              >
                <BallBadge ball={ball} />

                <div className="commentary-content">
                  <div className="delivery-heading">
                    <span className="delivery-over">
                      {ball.over_number + 1}.
                      {ball.ball_number}
                    </span>

                    <span className="delivery-result">
                      {ball.is_wicket
                        ? 'WICKET'
                        : `${totalRuns} ${
                            totalRuns === 1
                              ? 'run'
                              : 'runs'
                          }`}
                    </span>

                    {isAI && (
                      <span className="ai-indicator">
                        <Sparkles
                          size={12}
                          aria-hidden="true"
                        />
                        AI
                      </span>
                    )}
                  </div>

                  <p className="delivery-commentary">
                    {ball.commentary ||
                      'Commentary unavailable'}
                  </p>

                  <div className="delivery-meta">
                    <span>{ball.battingTeam}</span>

                    <span>
                      Innings {
                        ball.innings % 2 === 0 ? 2 : 1
                      }
                    </span>

                    <span>#{ball.seq}</span>

                    <span>
                      {isAI
                        ? 'AI commentary'
                        : 'Standard commentary'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}