const AUTH_KEY = 'krikbuzz_auth';

export function getTokenExpiry(token) {
  try {
    const payload = token.split('.')[1];

    const decoded = JSON.parse(
      atob(
        payload.replace(/-/g, '+').replace(/_/g, '/')
      )
    );

    return Number.isFinite(decoded.exp)
      ? decoded.exp * 1000
      : 0;
  } catch {
    return 0;
  }
}

export function isTokenExpired(token) {
  return getTokenExpiry(token) <= Date.now();
}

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

    if (
      !auth?.token ||
      !auth?.user ||
      isTokenExpired(auth.token)
    ) {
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