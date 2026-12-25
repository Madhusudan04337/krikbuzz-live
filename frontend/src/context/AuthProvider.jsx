import { useState } from 'react';
import { AuthContext } from './AuthContext';
import { authApi } from '../services/auth.api';

import {
  getAuth,
  saveAuth,
  clearAuth,
} from '../utils/authStorage';

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => getAuth());

  async function login(credentials) {
    const data = await authApi.login(credentials);

    saveAuth(data);
    setAuth(data);

    return data.user;
  }

  async function signup(credentials) {
    const data = await authApi.signup(credentials);

    saveAuth(data);
    setAuth(data);

    return data.user;
  }

  function logout() {
    clearAuth();
    setAuth(null);
  }

  const value = {
    user: auth?.user ?? null,
    token: auth?.token ?? null,
    isAuthenticated: Boolean(auth?.token),
    isAdmin: auth?.user?.role === 'admin',
    isFan: auth?.user?.role === 'fan',
    login,
    signup,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}