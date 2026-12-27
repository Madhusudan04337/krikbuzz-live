import {
  Radio,
  WifiOff,
  LoaderCircle,
  AlertCircle,
  Clock3,
} from 'lucide-react';

import Scoreboard from '../features/scoreboard/Scoreboard';
import ReplayPanel from '../features/replay/ReplayPanel';
import BallFeed from '../features/commentary/BallFeed';
import PredictionPanel from '../features/predictions/PredictionPanel';
import Leaderboard from '../features/leaderboard/Leaderboard';
import ChatPanel from '../features/chat/ChatPanel';
import AskPanel from '../features/ask/AskPanel';
import AdminPanel from '../features/admin/AdminPanel';

import { useLiveMatch } from '../hooks/useLiveMatch';
import { useAuth } from '../hooks/useAuth';

import '../styles/dashboard.css';

export default function MatchCentre({ match }) {
  const { user } = useAuth();

  const {
    match: liveMatch,
    balls,
    connectionStatus,
    loading,
    error,
    leaderboard,
    chatMessages,
  } = useLiveMatch(match);

  const isConnected =
    connectionStatus === 'connected';

  const sessionKey = user?.id ?? 'guest';

  return (
    <section
      className="match-centre"
      aria-label="Live match centre"
    >
      {/* Dashboard heading */}

      <div className="dashboard-heading">
        <div>
          <span className="dashboard-kicker">LIVE COVERAGE</span>
          <h2>Match centre</h2>

          <p>
            The score, the story and the fans around it.
          </p>
        </div>

        <div
          className={`dashboard-connection ${
            isConnected ? 'connected' : 'disconnected'
          }`}
          role="status"
        >
          {isConnected ? (
            <Radio size={16} aria-hidden="true" />
          ) : (
            <LoaderCircle
              size={16}
              className="spinner"
              aria-hidden="true"
            />
          )}

          {isConnected
            ? 'Live connection'
            : connectionStatus === 'reconnecting'
              ? 'Reconnecting'
              : 'Connecting'}
        </div>
      </div>

      {/* Reconnection notice */}

      {connectionStatus === 'reconnecting' && (
        <div
          className="dashboard-notice warning"
          role="status"
        >
          <WifiOff size={18} aria-hidden="true" />

          <div>
            <strong>Connection interrupted</strong>

            <p>
              Reconnecting automatically to recover
              missed deliveries.
            </p>
          </div>
        </div>
      )}

      {/* Full-width scoreboard */}

      <Scoreboard
        match={liveMatch}
        balls={balls}
      />

      <ReplayPanel match={liveMatch} connectionStatus={connectionStatus} />

      {/* Innings transition */}

      {liveMatch.inningsCompleted && (
        <div
          className="dashboard-notice info"
          role="status"
        >
          <Clock3 size={18} aria-hidden="true" />

          <div>
            <strong>Innings completed</strong>

            <p>Waiting for the next innings.</p>
          </div>
        </div>
      )}

      {/* Admin controls */}

      <AdminPanel
        key={`admin-${sessionKey}`}
        matchId={liveMatch.id}
      />

      {/* Main dashboard */}

      <div className="dashboard-grid">
        <div className="dashboard-primary">

          {/* Ball-by-ball commentary */}

          {loading ? (
            <div
              className="panel dashboard-loading"
              role="status"
            >
              <LoaderCircle
                size={30}
                className="spinner"
                aria-hidden="true"
              />

              <h3>Loading commentary</h3>

              <p>Retrieving recent deliveries...</p>
            </div>
          ) : (
            <>
              {error && (
                <div
                  className="dashboard-notice danger"
                  role="alert"
                >
                  <AlertCircle
                    size={18}
                    aria-hidden="true"
                  />

                  <div>
                    <strong>
                      Unable to load complete match history
                    </strong>

                    <p>{error}</p>
                  </div>
                </div>
              )}

              <BallFeed balls={balls} />
            </>
          )}

          {/* AI assistant */}

          <AskPanel
            key={`ask-${sessionKey}`}
            matchId={liveMatch.id}
          />
        </div>

        <div className="dashboard-secondary">

          {/* Predictions */}

          <PredictionPanel
            key={`prediction-${sessionKey}`}
            match={liveMatch}
            balls={balls}
          />

          {/* Leaderboard */}

          <Leaderboard
            leaderboard={leaderboard}
          />

          {/* Live fan chat */}

          <ChatPanel
            key={`chat-${sessionKey}`}
            matchId={liveMatch.id}
            messages={chatMessages}
            connectionStatus={connectionStatus}
          />
        </div>
      </div>
    </section>
  );
}