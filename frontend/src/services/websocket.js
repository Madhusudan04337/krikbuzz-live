export function createMatchSocket(matchId, since = 0) {
  const backendURL =
    import.meta.env.VITE_BACKEND_URL ||
    window.location.origin;

  const url = new URL('/ws', backendURL);

  url.protocol =
    url.protocol === 'https:' ? 'wss:' : 'ws:';

  url.search = new URLSearchParams({
    matchId,
    since: String(since),
  }).toString();

  return new WebSocket(url.toString());
}
