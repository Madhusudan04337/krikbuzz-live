import { apiRequest } from './api';

export const predictionApi = {
  submitPrediction(matchId, prediction, token) {
    return apiRequest(
      `/matches/${encodeURIComponent(matchId)}/predictions`,
      {
        method: 'POST',
        body: prediction,
        token,
      }
    );
  },
};