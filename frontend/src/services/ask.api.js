import { apiRequest } from './api';

export const askApi = {
  askQuestion(matchId, question, token) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/ask`,
      {
        method: 'POST',
        body: { question },
        token,
      }
    );
  },
};