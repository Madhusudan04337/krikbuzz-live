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

  getReplay(matchId, innings, until, signal) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/replay?innings=${innings}&until=${until}`,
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