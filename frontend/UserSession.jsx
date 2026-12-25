import { useAuth } from '../../hooks/useAuth';
import AuthForm from './AuthForm';

export default function UserSession() {
  const { user, isAuthenticated, logout } = useAuth();

  if (!isAuthenticated) {
    return <AuthForm />;
  }

  return (
    <section>
      <h2>Welcome, {user.name}</h2>

      <p>Email: {user.email}</p>
      <p>Role: {user.role}</p>

      <button onClick={logout}>
        Logout
      </button>
    </section>
  );
}