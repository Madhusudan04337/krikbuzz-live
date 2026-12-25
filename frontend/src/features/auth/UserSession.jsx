import './auth.css';

import {
  LogOut,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import AuthForm from './AuthForm';

export default function UserSession() {
  const { user, isAuthenticated, logout } = useAuth();

  if (!isAuthenticated) {
    return <AuthForm />;
  }

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase();

  const isAdmin = user.role === 'admin';

  return (
    <section
      className="user-session"
      aria-label="User account"
    >
      <div className="user-profile">
        <div className="user-avatar" aria-hidden="true">
          {initials}
        </div>

        <div className="user-details">
          <h2>{user.name}</h2>
          <p>{user.email}</p>

          <span className={`user-role ${isAdmin ? 'admin-role' : ''}`}>
            {isAdmin ? (
              <ShieldCheck size={13} aria-hidden="true" />
            ) : (
              <UserRound size={13} aria-hidden="true" />
            )}

            {isAdmin ? 'Administrator' : 'Fan account'}
          </span>
        </div>
      </div>

      <button
        type="button"
        className="logout-button"
        onClick={logout}
      >
        <LogOut size={17} aria-hidden="true" />
        Logout
      </button>
    </section>
  );
}