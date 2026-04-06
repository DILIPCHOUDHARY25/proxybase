import client from './client.js';

// Stats
export const getStats = () =>
  client.get('/api/admin/stats').then(r => r.data.data);

// Proxies
export const syncProxies = () =>
  client.get('/api/admin/proxies/sync').then(r => r.data.data);

export const getProxies = () =>
  client.get('/api/admin/proxies').then(r => r.data.data);

export const assignProxy = (id, userId) =>
  client.post(`/api/admin/proxies/${id}/assign`, { userId }).then(r => r.data.data);

export const deleteProxy = (id) =>
  client.delete(`/api/admin/proxies/${id}`).then(r => r.data.data);

// VPS
export const createVps = (data) =>
  client.post('/api/admin/vps', data).then(r => r.data.data);

export const getVps = () =>
  client.get('/api/admin/vps').then(r => r.data.data);

export const assignVps = (id, userId) =>
  client.post(`/api/admin/vps/${id}/assign`, { userId }).then(r => r.data.data);

export const deleteVps = (id) =>
  client.delete(`/api/admin/vps/${id}`).then(r => r.data.data);

// Users
export const getUsers = () =>
  client.get('/api/admin/users').then(r => r.data.data);

export const getUserDetail = (id) =>
  client.get(`/api/admin/users/${id}`).then(r => r.data.data);

export const createUser = (data) =>
  client.post('/api/admin/users', data).then(r => r.data.data);

export const resetUserPassword = (id, newPassword) =>
  client.put(`/api/admin/users/${id}/password`, { newPassword }).then(r => r.data.data);

export const deleteUser = (id) =>
  client.delete(`/api/admin/users/${id}`).then(r => r.data.data);

// Renewals
export const getRenewals = () =>
  client.get('/api/admin/renewals').then(r => r.data.data);

export const completeRenewal = (id, months) =>
  client.post(`/api/admin/renewals/${id}/complete`, { months }).then(r => r.data.data);
