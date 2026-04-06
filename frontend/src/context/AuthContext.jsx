import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { setAccessToken } from '../api/client.js';
import { login as loginApi, logout as logoutApi, refresh } from '../api/auth.api.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Access token stored in React state — never localStorage or sessionStorage
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while restoring session

  // Restore session on app load via httpOnly cookie
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const data = await refresh();
        setToken(data.accessToken);
        setAccessToken(data.accessToken);
        // Decode user from token payload
        const payload = JSON.parse(atob(data.accessToken.split('.')[1]));
        setUser({ id: payload.id, username: payload.username, role: payload.role });
      } catch {
        // No valid session — stay logged out
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await loginApi(username, password);
    setToken(data.accessToken);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await logoutApi(); } catch { /* ignore */ }
    setToken(null);
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};



export default AuthContext;
