import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import supabase from '../config/supabase.js';

/**
 * Generate a short-lived access token (JWT stored in React state).
 */
export const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
};

/**
 * Generate a refresh token (random bytes, stored as hash in DB, sent as httpOnly cookie).
 */
export const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

/**
 * Hash a refresh token for storage (SHA-256 one-way hash).
 */
export const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Store refresh token hash in DB.
 */
export const storeRefreshToken = async (userId, token, ipAddress, userAgent) => {
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

  const { error } = await supabase.from('refresh_tokens').insert({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt,
    ip_address: ipAddress || null,
    user_agent: userAgent || null,
  });

  if (error) throw new Error('Failed to store refresh token');
};

/**
 * Verify a refresh token against the DB. Returns the stored record or throws.
 */
export const verifyRefreshToken = async (token) => {
  const tokenHash = hashToken(token);

  const { data, error } = await supabase
    .from('refresh_tokens')
    .select('*, users(id, name, username, role)')
    .eq('token_hash', tokenHash)
    .single();

  if (error || !data) throw new Error('Invalid refresh token');
  if (new Date(data.expires_at) < new Date()) {
    // Expired — clean it up
    await supabase.from('refresh_tokens').delete().eq('token_hash', tokenHash);
    throw new Error('Refresh token expired');
  }

  return data;
};

/**
 * Delete a specific refresh token from DB.
 */
export const deleteRefreshToken = async (token) => {
  const tokenHash = hashToken(token);
  await supabase.from('refresh_tokens').delete().eq('token_hash', tokenHash);
};

/**
 * Delete ALL refresh tokens for a user (force logout everywhere).
 */
export const deleteAllRefreshTokensForUser = async (userId) => {
  await supabase.from('refresh_tokens').delete().eq('user_id', userId);
};

/**
 * Verify an access token JWT.
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Cookie options for the httpOnly refresh token.
 */
export const refreshCookieOptions = {
  httpOnly: true,
  secure: true, // MUST be true for sameSite: none
  sameSite: 'none', // Required for cross-domain cookies (vercel.app vs onrender.com)
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  path: '/api/auth',
};
