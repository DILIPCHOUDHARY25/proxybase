import bcrypt from 'bcrypt';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate.js';
import supabase from '../config/supabase.js';
import { decrypt } from '../config/encryption.js';

const SALT_ROUNDS = 12;

/**
 * GET /api/user/proxies
 * Returns proxies assigned to the current user, with decrypted passwords.
 */
export const getMyProxies = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('proxies')
      .select('*')
      .eq('assigned_to', req.user.id)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ success: false, error: error.message });

    const decrypted = data.map(p => ({
      ...p,
      proxy_password: p.proxy_password_enc ? decrypt(p.proxy_password_enc) : '',
      proxy_password_enc: undefined, // never send encrypted blob to client
    }));

    return res.json({ success: true, data: decrypted });
  } catch (err) {
    console.error('[getMyProxies]', err);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

/**
 * GET /api/user/vps
 * Returns VPS assigned to the current user, with decrypted passwords.
 */
export const getMyVps = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('vps')
      .select('*')
      .eq('assigned_to', req.user.id)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ success: false, error: error.message });

    const decrypted = data.map(v => ({
      ...v,
      root_password: v.root_password_enc ? decrypt(v.root_password_enc) : '',
      root_password_enc: undefined,
    }));

    return res.json({ success: true, data: decrypted });
  } catch (err) {
    console.error('[getMyVps]', err);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

/**
 * POST /api/user/proxies/:id/renew
 */
export const requestProxyRenewal = [
  param('id').isUUID().withMessage('Invalid proxy ID'),
  validate,
  async (req, res) => {
    try {
      // Verify ownership
      const { data: proxy, error } = await supabase
        .from('proxies')
        .select('id, ip, renewal_pending, assigned_to')
        .eq('id', req.params.id)
        .eq('assigned_to', req.user.id)
        .single();

      if (error || !proxy) {
        return res.status(404).json({ success: false, error: 'Proxy not found.' });
      }
      if (proxy.renewal_pending) {
        return res.status(409).json({ success: false, error: 'Renewal already pending.' });
      }

      await Promise.all([
        supabase.from('proxies').update({ renewal_pending: true }).eq('id', proxy.id),
        supabase.from('renewal_requests').insert({
          user_id: req.user.id,
          resource_type: 'proxy',
          resource_id: proxy.id,
          ip: proxy.ip,
          status: 'pending',
        }),
      ]);

      return res.json({ success: true, data: { message: 'Renewal requested.' } });
    } catch (err) {
      console.error('[requestProxyRenewal]', err);
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

/**
 * POST /api/user/vps/:id/renew
 */
export const requestVpsRenewal = [
  param('id').isUUID().withMessage('Invalid VPS ID'),
  validate,
  async (req, res) => {
    try {
      const { data: vps, error } = await supabase
        .from('vps')
        .select('id, ip, renewal_pending, assigned_to')
        .eq('id', req.params.id)
        .eq('assigned_to', req.user.id)
        .single();

      if (error || !vps) {
        return res.status(404).json({ success: false, error: 'VPS not found.' });
      }
      if (vps.renewal_pending) {
        return res.status(409).json({ success: false, error: 'Renewal already pending.' });
      }

      await Promise.all([
        supabase.from('vps').update({ renewal_pending: true }).eq('id', vps.id),
        supabase.from('renewal_requests').insert({
          user_id: req.user.id,
          resource_type: 'vps',
          resource_id: vps.id,
          ip: vps.ip,
          status: 'pending',
        }),
      ]);

      return res.json({ success: true, data: { message: 'Renewal requested.' } });
    } catch (err) {
      console.error('[requestVpsRenewal]', err);
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

/**
 * PUT /api/user/password
 */
export const changePassword = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters'),
  validate,
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;

      const { data: user } = await supabase
        .from('users')
        .select('password_hash')
        .eq('id', req.user.id)
        .single();

      const match = await bcrypt.compare(currentPassword, user.password_hash);
      if (!match) {
        return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
      }

      const hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      await supabase.from('users').update({ password_hash: hash }).eq('id', req.user.id);

      return res.json({ success: true, data: { message: 'Password updated.' } });
    } catch (err) {
      console.error('[changePassword]', err);
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

/**
 * GET /api/user/profile
 */
export const getProfile = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, username, created_at')
      .eq('id', req.user.id)
      .single();

    if (error) return res.status(500).json({ success: false, error: error.message });
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};
