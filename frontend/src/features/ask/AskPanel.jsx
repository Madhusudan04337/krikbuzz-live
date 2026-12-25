import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { askApi } from '../../services/ask.api';

const SAMPLE_QUESTIONS = [
  'What is the current score?',
  'How many wickets have fallen?',
  'What is the current run rate?',
  'What happened on the last ball?',
  'How many balls are remaining?',
  'What is the target?',
];

export default function AskPanel({ matchId }) {
  const { token, isAuthenticated } = useAuth();

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [askedQuestion, setAskedQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const value = question.trim();

    if (!value || loading) return;

    setLoading(true);
    setError('');
    setAnswer('');
    setAskedQuestion(value);

    try {
      const data = await askApi.askQuestion(
        matchId,
        value,
        token
      );

      setAnswer(data.answer);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="Ask the Match">
      <h2>Ask the Match</h2>

      <p>
        Ask questions about the ongoing cricket match.
      </p>

      {!isAuthenticated ? (
        <p>Login to ask questions.</p>
      ) : (
        <>
          <div>
            <h3>Suggested Questions</h3>

            {SAMPLE_QUESTIONS.map(item => (
              <button
                key={item}
                type="button"
                disabled={loading}
                onClick={() => setQuestion(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor={`ask-${matchId}`}>
              Your question
            </label>

            <input
              id={`ask-${matchId}`}
              type="text"
              value={question}
              onChange={event =>
                setQuestion(event.target.value)
              }
              placeholder="Ask about the match..."
              maxLength={500}
              disabled={loading}
              required
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
            >
              {loading ? 'Thinking...' : 'Ask'}
            </button>
          </form>

          {loading && (
            <p role="status">
              Analyzing match information...
            </p>
          )}

          {answer && (
            <div role="status">
              <strong>{askedQuestion}</strong>
              <p>{answer}</p>
            </div>
          )}

          {error && <p role="alert">{error}</p>}

          <small>
            Maximum 3 questions per minute.
            Answers are based on stored match data.
          </small>
        </>
      )}
    </section>
  );
}