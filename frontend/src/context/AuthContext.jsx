import React, { createContext, useState, useEffect } from 'react';
import api from '../api/client';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('smartpos_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  // Au chargement, vérifie que le token stocké est toujours valide
  useEffect(() => {
    const token = localStorage.getItem('smartpos_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {
        setUser(null);
        localStorage.removeItem('smartpos_token');
        localStorage.removeItem('smartpos_user');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, mot_de_passe) => {
    const res = await api.post('/auth/login', { email, mot_de_passe });
    localStorage.setItem('smartpos_token', res.data.token);
    localStorage.setItem('smartpos_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (nom, email, mot_de_passe) => {
    const res = await api.post('/auth/register', { nom, email, mot_de_passe });
    localStorage.setItem('smartpos_token', res.data.token);
    localStorage.setItem('smartpos_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('smartpos_token');
    localStorage.removeItem('smartpos_user');
    setUser(null);
  };

  // Vue "boutique publique" par défaut si personne n'est connecté ;
  // sinon la vue correspond au rôle du compte connecté.
  const activeView = user ? user.role : 'client';

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, activeView }}>
      {children}
    </AuthContext.Provider>
  );
}
