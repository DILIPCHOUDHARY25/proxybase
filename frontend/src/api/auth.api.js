import client from './client.js';

export const login = (username, password) =>
  client.post('/api/auth/login', { username, password }).then(r => r.data.data);

export const refresh = () =>
  client.post('/api/auth/refresh').then(r => r.data.data);

export const logout = () =>
  client.post('/api/auth/logout').then(r => r.data.data);

