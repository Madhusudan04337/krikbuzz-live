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
  ArrowRight,
  ChevronUp,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { createDemoCredentials } from '../../utils/demoCredentials';

export default function AuthForm() {
  const { login, signup } = useAuth();

  const [mode, setMode] = useState('login');
  const [expanded, setExpanded] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isSignup = mode === 'signup';

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || demoLoading) return;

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

  async function handleDemo() {
    if (loading || demoLoading) return;

    setError('');
    setDemoLoading(true);

    try {
      await signup(createDemoCredentials());
    } catch (err) {
      setError(err.message);
    } finally {
      setDemoLoading(false);
    }
  }

  const busy = loading || demoLoading;

  function changeMode(nextMode) {
    setMode(nextMode);
    setExpanded(true);
    setError('');
    setPassword('');
    setShowPassword(false);
  }

  return (
    <section className="auth-access" aria-label="Account authentication">
      <div className="auth-access-row">
        <div className="auth-access-heading">
          <div className="auth-access-icon"><UserRound size={22} aria-hidden="true" /></div>
          <div>
            <h2>Join the match</h2>
            <p>Predict overs, chat with fans and ask the match.</p>
          </div>
        </div>

        <div className="auth-access-actions">
          <button
            type="button"
            className="auth-access-signin"
            aria-expanded={expanded && !isSignup}
            aria-controls="account-form"
            disabled={busy}
            onClick={() => changeMode('login')}
          >
            <LogIn size={16} aria-hidden="true" /> Sign in
          </button>
          <button
            type="button"
            className="auth-access-signin"
            aria-expanded={expanded && isSignup}
            aria-controls="account-form"
            disabled={busy}
            onClick={() => changeMode('signup')}
          >
            Create account
          </button>
          <button
            type="button"
            className="btn-primary auth-demo-button"
            disabled={busy}
            onClick={handleDemo}
          >
            {demoLoading ? <LoaderCircle size={17} className="spinner" aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
            {demoLoading ? 'Starting demo...' : 'Try Demo'}
          </button>
        </div>
      </div>
      <p className="auth-demo-note">Try Demo creates a disposable fan account. Use a regular account to keep access after signing out.</p>
      {error && (
        <div className="auth-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div id="account-form" hidden={!expanded} className="auth-expanded">
        <div className="auth-expanded-heading">
          <h3>{isSignup ? 'Create your account' : 'Sign in to your account'}</h3>
          <button
            type="button"
            className="auth-collapse"
            disabled={busy}
            onClick={() => { setExpanded(false); setError(''); setPassword(''); setShowPassword(false); }}
          >
            <ChevronUp size={16} aria-hidden="true" /> Close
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
                  disabled={busy}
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
                disabled={busy}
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
                disabled={busy}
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
                disabled={busy}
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

          <button
            type="submit"
            className="btn-primary auth-submit"
            disabled={busy}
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
