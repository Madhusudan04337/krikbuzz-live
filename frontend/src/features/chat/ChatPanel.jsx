import { useState, useEffect, useRef } from 'react';

import {
  MessagesSquare,
  Send,
  ShieldCheck,
  LockKeyhole,
  LoaderCircle,
  AlertCircle,
  WifiOff,
  ArrowDown,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { chatApi } from '../../services/chat.api';

import './chat.css';

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase();
}

export default function ChatPanel({
  matchId,
  messages = [],
  connectionStatus,
}) {
  const {
    user,
    token,
    isAuthenticated,
    isFan,
  } = useAuth();

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showScrollButton, setShowScrollButton] =
    useState(false);

  const chatRef = useRef(null);
  const shouldAutoScroll = useRef(true);

  const isConnected =
    connectionStatus === 'connected';

  useEffect(() => {
    const container = chatRef.current;

    if (container && shouldAutoScroll.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages]);

  function handleScroll() {
    const container = chatRef.current;

    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    const isNearBottom = distanceFromBottom < 80;

    shouldAutoScroll.current = isNearBottom;
    setShowScrollButton(!isNearBottom);
  }

  function scrollToLatest() {
    const container = chatRef.current;

    if (!container) return;

    shouldAutoScroll.current = true;
    container.scrollTop = container.scrollHeight;

    setShowScrollButton(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const message = text.trim();

    if (
      !message ||
      sending ||
      !isConnected ||
      !isAuthenticated ||
      !isFan
    ) {
      return;
    }

    setSending(true);
    setError('');

    try {
      await chatApi.sendMessage(
        matchId,
        message,
        token
      );

      setText('');
      scrollToLatest();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      className="panel chat-panel"
      aria-label="Fan chat"
    >
      <div className="chat-header">
        <h2 className="panel-title">
          <MessagesSquare
            size={20}
            aria-hidden="true"
          />
          Live Fan Chat
        </h2>

        <span
          className={`chat-connection ${
            isConnected ? 'online' : 'offline'
          }`}
          role="status"
        >
          <span
            className="chat-status-dot"
            aria-hidden="true"
          />

          {isConnected
            ? 'Connected'
            : 'Connecting'}
        </span>
      </div>

      <p className="chat-subtitle">
        Connect with cricket fans in real time.
      </p>

      <div className="chat-window">
        <div
          className="chat-messages"
          ref={chatRef}
          onScroll={handleScroll}
          role="log"
          aria-label="Chat messages"
          aria-live="polite"
          aria-relevant="additions"
          tabIndex={0}
        >
          {messages.length === 0 ? (
            <div className="chat-empty">
              <MessagesSquare
                size={36}
                aria-hidden="true"
              />

              <h3>Start the conversation</h3>

              <p>
                Share your thoughts about the match.
              </p>
            </div>
          ) : (
            messages.map(message => {
              const isOwnMessage =
                message.userId === user?.id;

              return (
                <article
                  key={message.id}
                  className={`chat-message ${
                    isOwnMessage
                      ? 'own-message'
                      : ''
                  }`}
                >
                  <div
                    className="chat-avatar"
                    aria-hidden="true"
                  >
                    {getInitials(message.name)}
                  </div>

                  <div className="chat-message-content">
                    <div className="chat-message-meta">
                      <strong>
                        {isOwnMessage
                          ? 'You'
                          : message.name}
                      </strong>

                      <time dateTime={message.createdAt}>
                        {new Date(
                          message.createdAt
                        ).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                    </div>

                    <p className="chat-bubble">
                      {message.text}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {showScrollButton && (
          <button
            type="button"
            className="chat-scroll-button"
            onClick={scrollToLatest}
          >
            <ArrowDown size={14} aria-hidden="true" />
            Latest messages
          </button>
        )}
      </div>

      {!isConnected && (
        <div className="chat-offline" role="status">
          <WifiOff size={15} aria-hidden="true" />
          Waiting for live connection...
        </div>
      )}

      {!isAuthenticated ? (
        <div className="chat-locked">
          <LockKeyhole size={17} aria-hidden="true" />
          Sign in to join the conversation.
        </div>
      ) : !isFan ? (
        <div className="chat-locked">
          <LockKeyhole size={17} aria-hidden="true" />
          Chat is available to fans only.
        </div>
      ) : (
        <form
          className="chat-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor={`chat-${matchId}`}>
            Your message
          </label>

          <div className="chat-composer">
            <input
              id={`chat-${matchId}`}
              type="text"
              value={text}
              onChange={event =>
                setText(event.target.value)
              }
              maxLength={500}
              placeholder="Share your thoughts..."
              disabled={sending}
              autoComplete="off"
              required
            />

            <button
              type="submit"
              className="btn-primary chat-send"
              aria-label={
                sending
                  ? 'Sending message'
                  : 'Send message'
              }
              disabled={
                sending ||
                !text.trim() ||
                !isConnected
              }
            >
              {sending ? (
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

          <div className="chat-character-count">
            {text.length}/500
          </div>
        </form>
      )}

      {error && (
        <div className="chat-error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="chat-footer">
        <span>
          <ShieldCheck
            size={15}
            aria-hidden="true"
          />
          AI-moderated community
        </span>

        <small>5 messages / 10 sec</small>
      </div>
    </section>
  );
}