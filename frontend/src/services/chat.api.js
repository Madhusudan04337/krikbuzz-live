import { apiRequest } from './api';

export const chatApi = {
  getMessages(matchId, signal) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/chat`,
      { signal }
    );
  },

  sendMessage(matchId, text, token) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/chat`,
      {
        method: 'POST',
        body: { text },
        token,
      }
    );
  },
};