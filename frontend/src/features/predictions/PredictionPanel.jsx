import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { predictionApi } from '../../services/prediction.api';

import {
  PREDICTION_BUCKETS,
  getNextPredictionOver,
} from '../../utils/prediction';

export default function PredictionPanel({ match, balls }) {
  const { token, isAuthenticated, isFan } = useAuth();

  const [bucket, setBucket] = useState('0-5');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const nextOver = getNextPredictionOver(match, balls);

  async function handleSubmit(event) {
    event.preventDefault();

    if (nextOver === null || loading) return;

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await predictionApi.submitPrediction(
        match.id,
        {
          innings: match.currentInnings,
          over: nextOver,
          bucket,
        },
        token
      );

      setMessage(
        `Prediction submitted for over ${nextOver + 1}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="Over predictions">
      <h2>Predict the Next Over</h2>

      {!isAuthenticated ? (
        <p>Login to submit predictions.</p>
      ) : !isFan ? (
        <p>Predictions are available to fans only.</p>
      ) : nextOver === null ? (
        <p>No prediction window available.</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <p>Predict runs for over {nextOver + 1}</p>

          <fieldset disabled={loading}>
            <legend>Select a runs bucket</legend>

            {PREDICTION_BUCKETS.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name={`prediction-${match.id}`}
                  value={option}
                  checked={bucket === option}
                  onChange={() => setBucket(option)}
                />
                {option}
              </label>
            ))}
          </fieldset>

          <button type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Prediction'}
          </button>
        </form>
      )}

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}