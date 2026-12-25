const AUTH_KEY = 'krikbuzz_auth';

export function saveAuth(auth) {
  localStorage.setItem(
    AUTH_KEY,
    JSON.stringify(auth)
  );
}

export function getAuth() {
  try {
    const stored = localStorage.getItem(AUTH_KEY);

    if (!stored) return null;

    const auth = JSON.parse(stored);

    if (!auth?.token || !auth?.user) {
      clearAuth();
      return null;
    }

    return auth;
  } catch {
    clearAuth();
    return null;
  }
}

export function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
}