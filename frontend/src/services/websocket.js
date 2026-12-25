export function createMatchSocket(matchId, since = 0) {
  const protocol =
    window.location.protocol === 'https:'
      ? 'wss:'
      : 'ws:';

  const params = new URLSearchParams({
    matchId,
    since: String(since),
  });

  const url =
    `${protocol}//${window.location.host}/ws?${params}`;

  return new WebSocket(url);
}