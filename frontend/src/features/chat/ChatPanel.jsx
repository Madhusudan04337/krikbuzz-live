import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { chatApi } from '../../services/chat.api';

export default function ChatPanel({
  matchId,
  messages,
  connectionStatus,
}) {
  const { token, isAuthenticated, isFan } = useAuth();

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const message = text.trim();

    if (!message || sending) return;

    setSending(true);
    setError('');

    try {
      await chatApi.sendMessage(
        matchId,
        message,
        token
      );

      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-label="Fan chat">
      <h2>Live Fan Chat</h2>

      <div role="log" aria-live="polite">
        {messages.length === 0 ? (
          <p>No messages received yet.</p>
        ) : (
          messages.map(message => (
            <article key={message.id}>
              <strong>{message.name}</strong>

              <p>{message.text}</p>

              <small>
                {new Date(
                  message.createdAt
                ).toLocaleTimeString()}
              </small>

              <hr />
            </article>
          ))
        )}
      </div>

      {!isAuthenticated ? (
        <p>Login to participate in chat.</p>
      ) : !isFan ? (
        <p>Chat is available to fans only.</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <label htmlFor={`chat-${matchId}`}>
            Your message
          </label>

          <input
            id={`chat-${matchId}`}
            type="text"
            value={text}
            onChange={event => setText(event.target.value)}
            maxLength={500}
            placeholder="Share your thoughts..."
            disabled={sending}
            required
          />

          <button
            type="submit"
            disabled={
              sending ||
              !text.trim() ||
              connectionStatus !== 'connected'
            }
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      )}

      {error && <p role="alert">{error}</p>}

      <small>
        Maximum 5 messages per 10 seconds.
        Messages are moderated.
      </small>
    </section>
  );
}