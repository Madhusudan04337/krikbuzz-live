import { useState } from 'react';

import {
  Sparkles,
  Send,
  Database,
  ShieldCheck,
  LockKeyhole,
  LoaderCircle,
  AlertCircle,
  MessageCircle,
  Bot,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { askApi } from '../../services/ask.api';

import './ask.css';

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

    if (!value || loading || !isAuthenticated) return;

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
    <section
      className="panel ask-panel"
      aria-label="Ask the Match"
    >
      <div className="ask-header">
        <div className="ask-icon">
          <Sparkles size={24} aria-hidden="true" />
        </div>

        <div>
          <h2>Ask the Match</h2>
          <p>AI-powered cricket insights</p>
        </div>
      </div>

      <p className="ask-description">
        Get answers about the live score, wickets,
        overs and match statistics.
      </p>

      {!isAuthenticated ? (
        <div className="ask-locked">
          <LockKeyhole size={28} aria-hidden="true" />

          <h3>Unlock match insights</h3>

          <p>
            Sign in to ask questions about the match.
          </p>
        </div>
      ) : (
        <>
          <div className="ask-suggestions">
            <h3>Suggested questions</h3>

            <div className="suggestion-list">
              {SAMPLE_QUESTIONS.map(item => (
                <button
                  key={item}
                  type="button"
                  className={`suggestion-button ${
                    question === item ? 'selected' : ''
                  }`}
                  disabled={loading}
                  onClick={() => setQuestion(item)}
                >
                  <MessageCircle
                    size={13}
                    aria-hidden="true"
                  />

                  {item}
                </button>
              ))}
            </div>
          </div>

          <form
            className="ask-form"
            onSubmit={handleSubmit}
          >
            <label htmlFor={`ask-${matchId}`}>
              Your question
            </label>

            <div className="ask-composer">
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
                autoComplete="off"
                required
              />

              <button
                type="submit"
                className="btn-primary ask-submit"
                aria-label={
                  loading
                    ? 'Analyzing question'
                    : 'Ask question'
                }
                disabled={
                  loading || !question.trim()
                }
              >
                {loading ? (
                  <LoaderCircle
                    size={20}
                    className="spinner"
                    aria-hidden="true"
                  />
                ) : (
                  <Send
                    size={20}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            <div className="ask-character-count">
              {question.length}/500
            </div>
          </form>

          {loading && (
            <div className="ask-loading" role="status">
              <LoaderCircle
                size={22}
                className="spinner"
                aria-hidden="true"
              />

              <div>
                <strong>Analyzing your question</strong>

                <p>Retrieving relevant match information...</p>
              </div>
            </div>
          )}

          {answer && (
            <div className="ask-response" role="status">
              <div className="asked-question">
                <span>YOUR QUESTION</span>
                <p>{askedQuestion}</p>
              </div>

              <div className="assistant-heading">
                <Bot size={20} aria-hidden="true" />
                <strong>Match Assistant</strong>
              </div>

              <p className="assistant-answer">
                {answer}
              </p>

              <div className="answer-source">
                <Database
                  size={13}
                  aria-hidden="true"
                />

                Uses stored match data
              </div>
            </div>
          )}

          {error && (
            <div className="ask-error" role="alert">
              <AlertCircle
                size={18}
                aria-hidden="true"
              />

              <span>{error}</span>
            </div>
          )}
        </>
      )}

      <div className="ask-footer">
        <span>
          <ShieldCheck
            size={15}
            aria-hidden="true"
          />

          Grounded match insights
        </span>

        <small>3 questions / min</small>
      </div>
    </section>
  );
}