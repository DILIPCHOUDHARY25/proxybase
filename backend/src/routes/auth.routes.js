import { Router } from 'express';
import { loginLimiter } from '../middleware/rateLimiter.js';
import { login, loginValidation, refresh, logout } from '../controllers/auth.controller.js';

const router = Router();

router.post('/login', loginLimiter, loginValidation, login);
router.post('/refresh', refresh);
router.post('/logout', logout);

export default router;
