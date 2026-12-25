import Scoreboard from '../features/scoreboard/Scoreboard';
import BallFeed from '../features/commentary/BallFeed';
import PredictionPanel from '../features/predictions/PredictionPanel';
import Leaderboard from '../features/leaderboard/Leaderboard';
import ChatPanel from '../features/chat/ChatPanel';
import AskPanel from '../features/ask/AskPanel';
import { useLiveMatch } from '../hooks/useLiveMatch';
import AdminPanel from '../features/admin/AdminPanel';

export default function MatchCentre({ match }) {
  const {
    match: liveMatch,
    balls,
    connectionStatus,
    loading,
    error,
    leaderboard,
    chatMessages,
  } = useLiveMatch(match);

  return (
    <section>
      <p role="status">
        Connection: {connectionStatus.toUpperCase()}
      </p>

      <Scoreboard match={liveMatch} />
      <AdminPanel matchId={liveMatch.id} />

      <PredictionPanel
        match={liveMatch}
        balls={balls}
      />

      <hr />

      <Leaderboard leaderboard={leaderboard} />

      <hr />

      <ChatPanel
        matchId={liveMatch.id}
        messages={chatMessages}
        connectionStatus={connectionStatus}
      />

      <hr />

      <AskPanel matchId={liveMatch.id} />

      {liveMatch.inningsCompleted && (
        <p>Innings completed. Waiting for the next innings.</p>
      )}

      {connectionStatus === 'reconnecting' && (
        <p>Connection lost. Attempting to reconnect...</p>
      )}

      <hr />

      {loading && <p>Loading commentary...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && <BallFeed balls={balls} />}
    </section>
  );
}