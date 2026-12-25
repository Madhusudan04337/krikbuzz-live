import { useState } from 'react';

import {
  Target,
  LockKeyhole,
  Clock3,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Trophy,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { predictionApi } from '../../services/prediction.api';

import {
  PREDICTION_BUCKETS,
  getNextPredictionOver,
} from '../../utils/prediction';

import './predictions.css';

const BUCKET_LABELS = {
  '0-5': 'Low scoring',
  '6-10': 'Balanced',
  '11+': 'High scoring',
};

export default function PredictionPanel({ match, balls }) {
  const { token, isAuthenticated, isFan } = useAuth();

  const [bucket, setBucket] = useState('0-5');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittedKey, setSubmittedKey] = useState(null);

  const nextOver = getNextPredictionOver(match, balls);

  const predictionKey =
    `${match.id}-${match.currentInnings}-${nextOver}`;

  const alreadySubmitted =
    submittedKey === predictionKey;

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !isAuthenticated ||
      !isFan ||
      nextOver === null ||
      loading ||
      alreadySubmitted
    ) {
      return;
    }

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

      setSubmittedKey(predictionKey);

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
    <section
      className="panel prediction-panel"
      aria-label="Over predictions"
    >
      <h2 className="panel-title">
        <Target size={20} aria-hidden="true" />
        Predict the Next Over
      </h2>

      <p className="prediction-subtitle">
        Predict the runs. Earn points. Climb the leaderboard.
      </p>

      {!isAuthenticated ? (
        <div className="prediction-state">
          <LockKeyhole size={28} aria-hidden="true" />
          <h3>Join the prediction challenge</h3>
          <p>Sign in to submit your predictions.</p>
        </div>
      ) : !isFan ? (
        <div className="prediction-state">
          <LockKeyhole size={28} aria-hidden="true" />
          <p>Predictions are available to fans only.</p>
        </div>
      ) : nextOver === null ? (
        <div className="prediction-state">
          <Clock3 size={28} aria-hidden="true" />
          <h3>Prediction window closed</h3>
          <p>Waiting for the next available over.</p>
        </div>
      ) : (
        <form
          className="prediction-form"
          onSubmit={handleSubmit}
        >
          <div className="prediction-over">
            <div>
              <span>UPCOMING OVER</span>
              <h3>Over {nextOver + 1}</h3>
            </div>

            <span className="status-badge">
              {alreadySubmitted ? 'SUBMITTED' : 'OPEN'}
            </span>
          </div>

          <fieldset
            className="prediction-fieldset"
            disabled={loading || alreadySubmitted}
          >
            <legend>
              How many runs will be scored?
            </legend>

            <div className="bucket-grid">
              {PREDICTION_BUCKETS.map(option => (
                <label
                  key={option}
                  className={`bucket-option ${
                    bucket === option ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name={`prediction-${match.id}`}
                    value={option}
                    checked={bucket === option}
                    onChange={() => setBucket(option)}
                  />

                  <strong>{option}</strong>
                  <span>Runs</span>

                  <small>
                    {BUCKET_LABELS[option]}
                  </small>
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="btn-primary prediction-submit"
            disabled={loading || alreadySubmitted}
          >
            {loading ? (
              <LoaderCircle
                size={18}
                className="spinner"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                size={18}
                aria-hidden="true"
              />
            )}

            {loading
              ? 'Submitting...'
              : alreadySubmitted
                ? 'Prediction Submitted'
                : 'Submit Prediction'}
          </button>
        </form>
      )}

      {message && (
        <div className="prediction-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="prediction-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="prediction-rules">
        <h3>
          <Trophy size={15} aria-hidden="true" />
          Scoring system
        </h3>

        <div className="points-grid">
          <div>
            <strong className="points-correct">+10</strong>
            <span>Correct</span>
          </div>

          <div>
            <strong className="points-adjacent">+3</strong>
            <span>Adjacent</span>
          </div>

          <div>
            <strong>0</strong>
            <span>Incorrect</span>
          </div>
        </div>

        <p>
          One prediction per over. Predictions lock when
          the over begins.
        </p>
      </div>
    </section>
  );
}