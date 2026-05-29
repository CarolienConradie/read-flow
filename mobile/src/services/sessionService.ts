import axios from 'axios';
import { API_BASE_URL } from '../constants';
import { ReadingSession, SessionResult } from '../types';

const api = axios.create({ baseURL: API_BASE_URL, timeout: 10000 });

export const sessionService = {
  saveSession: async (
    token: string,
    data: { passageId: string } & SessionResult
  ): Promise<ReadingSession> => {
    const { data: session } = await api.post<ReadingSession>(
      '/sessions',
      {
        passage_id: data.passageId,
        wpm: data.wpm,
        comprehension_score: data.comprehensionScore,
        time_taken: data.timeTaken,
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return session;
  },

  getSessions: async (token: string): Promise<ReadingSession[]> => {
    const { data } = await api.get<ReadingSession[]>('/sessions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  },
};
