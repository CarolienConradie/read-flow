import axios from 'axios';
import { API_BASE_URL } from '../constants';
import { User } from '../types';

const api = axios.create({ baseURL: API_BASE_URL, timeout: 10000 });

interface AuthResponse {
  user: User;
  token: string;
}

export const authService = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    return data;
  },

  signup: async (name: string, email: string, password: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/signup', { name, email, password });
    return data;
  },

  logout: async (token: string): Promise<void> => {
    await api.post('/auth/logout', {}, { headers: { Authorization: `Bearer ${token}` } });
  },
};
