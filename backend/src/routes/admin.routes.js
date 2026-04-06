import { Router } from 'express';
import { verifyAccessToken } from '../middleware/auth.js';
import { adminOnly } from '../middleware/adminOnly.js';
import {
  getStats,
  syncProxiesHandler,
  getProxies,
  assignProxy,
  deleteProxy,
  createVps,
  getVps,
  assignVps,
  deleteVps,
  getUsers,
  createUser,
  resetUserPassword,
  getUserDetail,
  deleteUser,
  getRenewals,
  completeRenewal,
} from '../controllers/admin.controller.js';

const router = Router();

// All admin routes require auth + admin role
router.use(verifyAccessToken, adminOnly);

// Stats
router.get('/stats', getStats);

// Proxies
router.get('/proxies/sync', syncProxiesHandler);
router.get('/proxies', getProxies);
router.post('/proxies/:id/assign', assignProxy);
router.delete('/proxies/:id', deleteProxy);

// VPS
router.post('/vps', createVps);
router.get('/vps', getVps);
router.post('/vps/:id/assign', assignVps);
router.delete('/vps/:id', deleteVps);

// Users
router.get('/users', getUsers);
router.post('/users', createUser);
router.get('/users/:id', getUserDetail);
router.put('/users/:id/password', resetUserPassword);
router.delete('/users/:id', deleteUser);

// Renewals
router.get('/renewals', getRenewals);
router.post('/renewals/:id/complete', completeRenewal);

export default router;
