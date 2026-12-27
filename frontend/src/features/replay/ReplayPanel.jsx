import { useEffect, useMemo, useRef, useState } from 'react';
import { History, Radio, ChevronLeft, ChevronRight } from 'lucide-react';

import { matchApi } from '../../services/match.api';
import BallBadge from '../../components/BallBadge';
import { describeReplayDelivery, groupReplayOvers } from './replayNavigation';
import './replay.css';

export default function ReplayPanel({ match, connectionStatus }) {
  const [replay, setReplay] = useState(null);
  const [position, setPosition] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestRef = useRef(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  async function loadReplay(innings) {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError('');
    setReplay(null);

    try {
      const data = await matchApi.getReplay(
        match.id, innings, match.lastSeq, controller.signal
      );

      if (requestRef.current !== controller || controller.signal.aborted) return;
      setPosition(Math.max(0, data.balls.length - 1));
      setReplay(data);
    } catch (err) {
      if (!controller.signal.aborted && requestRef.current === controller) {
        setError(err.message);
      }
    } finally {
      if (!controller.signal.aborted && requestRef.current === controller) {
        setLoading(false);
        requestRef.current = null;
      }
    }
  }

  function goLive() {
    requestRef.current?.abort();
    requestRef.current = null;
    setReplay(null);
    setLoading(false);
    setError('');
    setPosition(0);
  }

  const viewingReplay = loading || replay !== null;
  const ball = replay?.balls[position];
  const count = replay?.balls.length ?? 0;
  const newDeliveries = replay
    ? Math.max(0, match.lastSeq - replay.snapshotSeq)
    : 0;

  const overs = useMemo(() => groupReplayOvers(replay?.balls), [replay]);
  const activeOver = overs.find(group => group.over === ball?.over_number);
  const wickets = useMemo(
    () => replay?.balls.flatMap((delivery, index) =>
      delivery.is_wicket ? [{ delivery, index }] : []) ?? [],
    [replay]
  );

  function chooseOver(over) {
    const group = overs.find(item => item.over === Number(over));
    if (group) setPosition(group.deliveries[0].index);
  }

  return (
    <section className="panel replay-panel" aria-label="Innings Explorer">
      <header className="replay-header">
        <div className="replay-heading">
          <div className="replay-emblem">
            <History size={23} aria-hidden="true" />
          </div>
          <div>
            <h2>Innings Explorer</h2>
            <p>Find a delivery. Revisit the score at that moment.</p>
          </div>
        </div>

        <div className="replay-actions">
          {viewingReplay ? (
            <button type="button" className="btn-primary replay-live-button" onClick={goLive}>
              <Radio size={16} aria-hidden="true" /> Go live
            </button>
          ) : (
            <>
              {match.currentInnings % 2 === 0 && (
                <button type="button" className="replay-button"
                  onClick={() => loadReplay(match.currentInnings - 1)}>
                  First innings
                </button>
              )}
              <button type="button" className="btn-primary"
                onClick={() => loadReplay(match.currentInnings)}>
                Explore current innings <ChevronRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </header>

      {loading && <p className="replay-state" role="status">Loading delivery history…</p>}
      {error && <p className="replay-state replay-error" role="alert">{error}</p>}

      {replay && (
        <div className="replay-body">
          <div className="replay-context">
            <div className="replay-context-group">
              <span className="replay-label">Historical snapshot</span>
              <span>
                Match {Math.ceil(replay.innings / 2)} · Innings {replay.innings % 2 === 0 ? 2 : 1}
              </span>
            </div>
            <div className="replay-context-group">
              <span className={connectionStatus === 'connected' ? 'replay-feed connected' : 'replay-feed'}>
                <span className="replay-feed-dot" aria-hidden="true" />
                {connectionStatus === 'connected' ? 'Live feed connected' : connectionStatus === 'reconnecting' ? 'Live feed reconnecting' : 'Live feed connecting'}
              </span>
              <span>{newDeliveries} new deliveries received since snapshot</span>
            </div>
          </div>

          {replay.truncated && (
            <p className="replay-error">Showing the first 500 deliveries of this innings.</p>
          )}

          {!ball ? <p className="replay-state">No deliveries at this snapshot yet.</p> : (
            <>
              <div className="replay-workspace">
                <div className="replay-score">
                  <div className="replay-score-top">
                    <span>{replay.battingTeam} · Historical score</span>
                    <span className="replay-sequence">#{ball.seq}</span>
                  </div>
                  <div className="replay-score-main">
                    <strong>{ball.scoreboard.runs}<span>/{ball.scoreboard.wickets}</span></strong>
                    <span>{ball.scoreboard.overs} overs</span>
                  </div>
                  <div className="replay-score-detail">
                    <div>
                      <span>Run rate</span>
                      <b>{ball.scoreboard.runRate.toFixed(2)}</b>
                    </div>
                    <div>
                      <span>Extras</span>
                      <b>{ball.scoreboard.extras}</b>
                    </div>
                    <div>
                      <span>Legal balls</span>
                      <b>{ball.scoreboard.legalBalls}</b>
                    </div>
                  </div>
                  {replay.target != null && (
                    <p className="replay-target">
                      Target {replay.target} · {Math.max(0, replay.target - ball.scoreboard.runs)} runs required
                    </p>
                  )}
                  <div className="replay-delivery">
                    <BallBadge ball={ball} />
                    <div>
                      <strong>Over {ball.over_number + 1} · Ball {ball.ball_number}</strong>
                      <p>{ball.commentary || 'Commentary unavailable'}</p>
                      <small>{ball.is_legal ? 'Legal delivery' : 'Extra delivery'}</small>
                    </div>
                  </div>
                </div>

                <div className="replay-navigation">
                  <div className="replay-map-heading">
                    <div>
                      <h3>Over map</h3>
                      <p>Runs in each recorded over</p>
                    </div>
                    <span className="replay-map-key">Runs <span>· W = wicket</span></span>
                  </div>
                  <div className="replay-over-map" aria-label="Select an over">
                    {overs.map(group => (
                      <button
                        key={group.over}
                        type="button"
                        className="replay-over-cell"
                        aria-pressed={group.over === activeOver?.over}
                        aria-label={`Over ${group.over + 1}, ${group.runs} runs, ${group.wickets} wickets, ${group.legalBalls} legal balls`}
                        onClick={() => chooseOver(group.over)}
                      >
                        <span>{String(group.over + 1).padStart(2, '0')}</span>
                        <strong>{group.runs}</strong>
                        {group.wickets > 0 && <small>{group.wickets}W</small>}
                      </button>
                    ))}
                  </div>
                  {activeOver && (
                    <div className="replay-selectors">
                      <label>
                        Over
                        <select value={activeOver.over} onChange={event => chooseOver(event.target.value)}>
                          {overs.map(group => (
                            <option key={group.over} value={group.over}>Over {group.over + 1}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Delivery
                        <select value={ball.seq} onChange={event => {
                          const selected = activeOver.deliveries.find(item =>
                            String(item.ball.seq) === event.target.value);
                          if (selected) setPosition(selected.index);
                        }}>
                          {activeOver.deliveries.map(({ ball: delivery }) => (
                            <option key={delivery.seq} value={delivery.seq}>{describeReplayDelivery(delivery)}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                  {wickets.length > 0 && (
                    <div className="replay-wickets">
                      <span>Jump to wicket</span>
                      <div>
                        {wickets.map(({ delivery, index }) => (
                          <button key={delivery.seq} type="button"
                            className="replay-wicket-button"
                            aria-pressed={position === index}
                            aria-label={`Wicket in over ${delivery.over_number + 1}, ball ${delivery.ball_number}, sequence ${delivery.seq}`}
                            onClick={() => setPosition(index)}>
                            O{delivery.over_number + 1} · B{delivery.ball_number}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="replay-transport">
                <button type="button" className="replay-button"
                  disabled={position === 0} onClick={() => setPosition(value => value - 1)}>
                  <ChevronLeft size={16} aria-hidden="true" /> Previous
                </button>
                <label className="replay-slider-label">
                  <span>Delivery <b>{position + 1}</b> of {count}</span>
                  <input
                    type="range"
                    min={0}
                    max={count - 1}
                    value={position}
                    aria-valuetext={`Delivery ${position + 1} of ${count}, score ${ball.scoreboard.runs} for ${ball.scoreboard.wickets}`}
                    onChange={event => setPosition(Number(event.target.value))}
                  />
                </label>
                <button type="button" className="replay-button"
                  disabled={position === count - 1} onClick={() => setPosition(value => value + 1)}>
                  Next <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
