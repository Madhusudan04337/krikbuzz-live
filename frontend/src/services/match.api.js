import { apiRequest } from './api';

export const matchApi = {
  getMatches(signal) {
    return apiRequest('/matches', { signal });
  },

  getBalls(matchId, since = 0, signal) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/balls?since=${since}`,
      { signal }
    );
  },

  getLeaderboard(matchId) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/leaderboard`
    );
  },

  simulateBall(matchId, token) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/simulate`,
      {
        method: 'POST',
        token,
      }
    );
  },
};