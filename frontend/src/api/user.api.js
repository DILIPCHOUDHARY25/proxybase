import client from './client.js';

export const getMyProxies = () =>
  client.get('/api/user/proxies').then(r => r.data.data);

export const getMyVps = () =>
  client.get('/api/user/vps').then(r => r.data.data);

export const requestProxyRenewal = (id) =>
  client.post(`/api/user/proxies/${id}/renew`).then(r => r.data.data);

export const requestVpsRenewal = (id) =>
  client.post(`/api/user/vps/${id}/renew`).then(r => r.data.data);

export const changePassword = (currentPassword, newPassword) =>
  client.put('/api/user/password', { currentPassword, newPassword }).then(r => r.data.data);

export const getProfile = () =>
  client.get('/api/user/profile').then(r => r.data.data);
