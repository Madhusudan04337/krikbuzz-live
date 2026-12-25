import { useEffect, useState } from 'react';
import { matchApi } from '../services/match.api';

export function useBallHistory(matchId, initialSeq) {
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!matchId) return;

    const controller = new AbortController();

    async function loadBalls() {
      try {
        const since = Math.max(0, initialSeq - 20);

        const data = await matchApi.getBalls(
          matchId,
          since,
          controller.signal
        );

        setBalls(data.balls);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBalls();

    return () => controller.abort();
  }, [matchId, initialSeq]);

  return { balls, setBalls, loading, error };
}