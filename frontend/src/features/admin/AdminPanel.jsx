import { useState } from 'react';

import {
  ShieldCheck,
  Zap,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { matchApi } from '../../services/match.api';

export default function AdminPanel({ matchId }) {
  const { token, isAdmin } = useAuth();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!isAdmin) return null;

  async function handleSimulate() {
    if (loading || !isAdmin) return;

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
    <section
      className="panel admin-panel"
      aria-label="Admin controls"
    >
      <div className="admin-panel-content">
        <div className="admin-heading">
          <div className="admin-icon">
            <ShieldCheck
              size={22}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>Admin Controls</h2>

            <p>
              Manually generate an additional delivery.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn-primary admin-action"
          onClick={handleSimulate}
          disabled={loading}
        >
          {loading ? (
            <LoaderCircle
              size={17}
              className="spinner"
              aria-hidden="true"
            />
          ) : (
            <Zap size={17} aria-hidden="true" />
          )}

          {loading
            ? 'Generating...'
            : 'Simulate Ball'}
        </button>
      </div>

      {message && (
        <div
          className="admin-success"
          role="status"
        >
          <CheckCircle2
            size={17}
            aria-hidden="true"
          />

          {message}
        </div>
      )}

      {error && (
        <div
          className="admin-error"
          role="alert"
        >
          <AlertCircle
            size={17}
            aria-hidden="true"
          />

          {error}
        </div>
      )}
    </section>
  );
}