import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_URL });

// Injecte automatiquement le token JWT sur chaque requête si présent
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartpos_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Déconnecte automatiquement l'utilisateur si son token est invalide/expiré
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('smartpos_token');
      localStorage.removeItem('smartpos_user');
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_URL };
