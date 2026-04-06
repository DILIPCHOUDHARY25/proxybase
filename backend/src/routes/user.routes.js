import { Router } from 'express';
import { verifyAccessToken } from '../middleware/auth.js';
import {
  getMyProxies,
  getMyVps,
  requestProxyRenewal,
  requestVpsRenewal,
  changePassword,
  getProfile,
} from '../controllers/user.controller.js';

const router = Router();

// All user routes require auth
router.use(verifyAccessToken);

router.get('/proxies', getMyProxies);
router.get('/vps', getMyVps);
router.post('/proxies/:id/renew', requestProxyRenewal);
router.post('/vps/:id/renew', requestVpsRenewal);
router.put('/password', changePassword);
router.get('/profile', getProfile);

export default router;
