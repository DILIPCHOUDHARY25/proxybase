import bcrypt from 'bcrypt';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import supabase from '../config/supabase.js';
import {
  generateAccessToken,
  generateRefreshToken,
  storeRefreshToken,
  verifyRefreshToken,
  deleteRefreshToken,
  refreshCookieOptions,
} from '../services/tokenService.js';

/**
 * POST /api/auth/login
 */
export const loginValidation = [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Find user
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username.toLowerCase().trim())
      .single();

    if (error || !user) {
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }

    // Verify password
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();

    // Store refresh token in DB
    await storeRefreshToken(
      user.id,
      refreshToken,
      req.ip,
      req.headers['user-agent']
    );

    // Set httpOnly cookie
    res.cookie('refreshToken', refreshToken, refreshCookieOptions);

    return res.json({
      success: true,
      data: {
        accessToken,
        user: { id: user.id, name: user.name, username: user.username, role: user.role },
      },
    });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

/**
 * POST /api/auth/refresh
 * Reads httpOnly cookie, issues new access token.
 */
export const refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, error: 'No refresh token.' });
    }

    const record = await verifyRefreshToken(token);
    const user = record.users;

    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found.' });
    }

    const accessToken = generateAccessToken(user);

    return res.json({
      success: true,
      data: { accessToken },
    });
  } catch (err) {
    // Clear bad cookie
    res.clearCookie('refreshToken', { path: '/api/auth' });
    return res.status(401).json({ success: false, error: err.message || 'Invalid session.' });
  }
};

/**
 * POST /api/auth/logout
 */
export const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      await deleteRefreshToken(token);
    }
    res.clearCookie('refreshToken', { path: '/api/auth' });
    return res.json({ success: true, data: { message: 'Logged out successfully.' } });
  } catch (err) {
    console.error('[logout]', err);
    res.clearCookie('refreshToken', { path: '/api/auth' });
    return res.json({ success: true, data: { message: 'Logged out.' } });
  }
};
