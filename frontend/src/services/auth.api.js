import { apiRequest } from './api';

export const authApi = {
  signup({ name, email, password }) {
    return apiRequest('/auth/signup', {
      method: 'POST',
      body: { name, email, password },
    });
  },

  login({ email, password }) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },
};