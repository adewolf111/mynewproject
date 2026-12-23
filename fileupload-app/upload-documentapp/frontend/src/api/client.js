import axios from 'axios';

/**
 * Relative baseURL on purpose: in development Vite proxies /api to
 * localhost:5000, and in production the same path works behind nginx.
 */
export const api = axios.create({ baseURL: '/api' });

/** Turn an axios failure into a plain, displayable message. */
export function toMessage(error) {
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the API. Is the backend running on port 5000?';
  return error?.message || 'Something went wrong.';
}
