import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { matchApi } from '../../services/match.api';

export default function AdminPanel({ matchId }) {
  const { token, isAdmin } = useAuth();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!isAdmin) return null;

  async function handleSimulate() {
    if (loading) return;

    setLoading(true);
    setMessage('');
    setError('');

    try {
      const data = await matchApi.simulateBall(
        matchId,
        token
      );

      setMessage(
        `Ball ${data.ball.seq} generated successfully.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="Admin controls">
      <h2>Admin Controls</h2>

      <p>Manually generate an additional delivery.</p>

      <button
        type="button"
        onClick={handleSimulate}
        disabled={loading}
      >
        {loading ? 'Generating...' : 'Simulate Ball'}
      </button>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}