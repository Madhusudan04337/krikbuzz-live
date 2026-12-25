import { apiRequest } from './api';

export const chatApi = {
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