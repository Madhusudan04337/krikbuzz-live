import { useState } from 'react';

import {
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  LoaderCircle,
  AlertCircle,
  Trophy,
  MessagesSquare,
  Sparkles,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

export default function AuthForm() {
  const { login, signup } = useAuth();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isSignup = mode === 'signup';

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setError('');
    setLoading(true);

    try {
      if (isSignup) {
        await signup({ name, email, password });
      } else {
        await login({ email, password });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
    setPassword('');
    setShowPassword(false);
  }

  return (
    <section
      className="auth-layout"
      aria-label="Account authentication"
    >
      <div className="auth-intro">
        <span className="auth-eyebrow">
          THE FAN EXPERIENCE
        </span>

        <h2>
          Get closer to <span>the game.</span>
        </h2>

        <p>
          Join the cricket community and experience
          every delivery in real time.
        </p>

        <div className="auth-benefits">
          <div>
            <Trophy size={20} aria-hidden="true" />
            <span>Predict overs and earn points</span>
          </div>

          <div>
            <MessagesSquare size={20} aria-hidden="true" />
            <span>Chat with cricket fans</span>
          </div>

          <div>
            <Sparkles size={20} aria-hidden="true" />
            <span>Explore AI-powered match insights</span>
          </div>
        </div>
      </div>

      <div className="auth-form-container">
        <div className="auth-tabs">
          <button
            type="button"
            className={!isSignup ? 'active' : ''}
            aria-pressed={!isSignup}
            disabled={loading}
            onClick={() => changeMode('login')}
          >
            Sign in
          </button>

          <button
            type="button"
            className={isSignup ? 'active' : ''}
            aria-pressed={isSignup}
            disabled={loading}
            onClick={() => changeMode('signup')}
          >
            Create account
          </button>
        </div>

        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          {isSignup && (
            <div className="form-field">
              <label htmlFor="name">Full name</label>

              <div className="input-wrapper">
                <UserRound
                  size={18}
                  className="input-icon"
                  aria-hidden="true"
                />

                <input
                  id="name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  maxLength={100}
                  autoComplete="name"
                  disabled={loading}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="email">Email address</label>

            <div className="input-wrapper">
              <Mail
                size={18}
                className="input-icon"
                aria-hidden="true"
              />

              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                maxLength={255}
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>

            <div className="input-wrapper password-wrapper">
              <LockKeyhole
                size={18}
                className="input-icon"
                aria-hidden="true"
              />

              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                minLength={isSignup ? 8 : undefined}
                autoComplete={
                  isSignup
                    ? 'new-password'
                    : 'current-password'
                }
                disabled={loading}
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showPassword
                    ? 'Hide password'
                    : 'Show password'
                }
                onClick={() => setShowPassword(previous => !previous)}
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>

            {isSignup && (
              <small>Use at least 8 characters.</small>
            )}
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary auth-submit"
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle
                size={18}
                className="spinner"
                aria-hidden="true"
              />
            ) : isSignup ? (
              <UserPlus size={18} aria-hidden="true" />
            ) : (
              <LogIn size={18} aria-hidden="true" />
            )}

            {loading
              ? 'Please wait...'
              : isSignup
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>
      </div>
    </section>
  );
}