import bcrypt from 'bcrypt';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate.js';
import supabase from '../config/supabase.js';
import { encrypt, decrypt } from '../config/encryption.js';
import { syncProxies, getAllProxies } from '../services/proxySellerService.js';

const SALT_ROUNDS = 12;

// ─── Stats ────────────────────────────────────────────────────────────────────

export const getStats = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const in14Days = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const [proxiesRes, vpsRes, usersRes, pendingRes] = await Promise.all([
      supabase.from('proxies').select('id, assigned_to, due_date', { count: 'exact' }),
      supabase.from('vps').select('id, assigned_to, due_date', { count: 'exact' }),
      supabase.from('users').select('id', { count: 'exact' }).eq('role', 'user'),
      supabase.from('renewal_requests').select('id', { count: 'exact' }).eq('status', 'pending'),
    ]);

    const proxies = proxiesRes.data || [];
    const vpsItems = vpsRes.data || [];

    const expiringSoon = [
      ...proxies.filter(p => p.due_date && p.due_date >= today && p.due_date <= in14Days),
      ...vpsItems.filter(v => v.due_date && v.due_date >= today && v.due_date <= in14Days),
    ].length;

    const unassigned = [
      ...proxies.filter(p => !p.assigned_to),
      ...vpsItems.filter(v => !v.assigned_to),
    ].length;

    return res.json({
      success: true,
      data: {
        totalProxies: proxies.length,
        totalVps: vpsItems.length,
        customers: usersRes.count || 0,
        unassigned,
        expiringSoon,
        pendingRenewals: pendingRes.count || 0,
      },
    });
  } catch (err) {
    console.error('[getStats]', err);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

// ─── Proxies ──────────────────────────────────────────────────────────────────

export const syncProxiesHandler = async (req, res) => {
  try {
    const data = await syncProxies();
    return res.json({ success: true, data });
  } catch (err) {
    console.error('[syncProxies]', err);
    return res.status(500).json({ success: false, error: err.message || 'Sync failed.' });
  }
};

export const getProxies = async (req, res) => {
  try {
    const data = await getAllProxies();
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

export const assignProxy = [
  param('id').isUUID().withMessage('Invalid proxy ID'),
  validate,
  async (req, res) => {
    try {
      const { userId } = req.body; // null to unassign
      const { data, error } = await supabase
        .from('proxies')
        .update({ assigned_to: userId || null })
        .eq('id', req.params.id)
        .select('*, users(id, name, username)')
        .single();

      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

export const deleteProxy = [
  param('id').isUUID().withMessage('Invalid proxy ID'),
  validate,
  async (req, res) => {
    try {
      const { error } = await supabase.from('proxies').delete().eq('id', req.params.id);
      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data: { message: 'Proxy deleted.' } });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

// ─── VPS ─────────────────────────────────────────────────────────────────────

export const createVps = [
  body('ip').trim().notEmpty().withMessage('IP is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
  async (req, res) => {
    try {
      const { ip, os, cpu, ram, storage, location, rootUsername, password, purchasedOn, dueDate, price } = req.body;
      const passwordEnc = encrypt(password);

      const { data, error } = await supabase
        .from('vps')
        .insert({
          ip,
          os: os || null,
          cpu: cpu || null,
          ram: ram || null,
          storage: storage || null,
          location: location || null,
          root_username: rootUsername || 'root',
          root_password_enc: passwordEnc,
          purchased_on: purchasedOn || null,
          due_date: dueDate || null,
          price: parseFloat(price) || 0,
        })
        .select()
        .single();

      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.status(201).json({ success: true, data });
    } catch (err) {
      console.error('[createVps]', err);
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

export const getVps = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('vps')
      .select('*, users(id, name, username)')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ success: false, error: error.message });
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

export const assignVps = [
  param('id').isUUID().withMessage('Invalid VPS ID'),
  validate,
  async (req, res) => {
    try {
      const { userId } = req.body;
      const { data, error } = await supabase
        .from('vps')
        .update({ assigned_to: userId || null })
        .eq('id', req.params.id)
        .select('*, users(id, name, username)')
        .single();

      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

export const deleteVps = [
  param('id').isUUID().withMessage('Invalid VPS ID'),
  validate,
  async (req, res) => {
    try {
      const { error } = await supabase.from('vps').delete().eq('id', req.params.id);
      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data: { message: 'VPS deleted.' } });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

// ─── Users ────────────────────────────────────────────────────────────────────

export const getUsers = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, name, username, role, created_at')
      .eq('role', 'user')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ success: false, error: error.message });

    // Get proxy/vps counts per user
    const userIds = users.map(u => u.id);
    const [proxyCounts, vpsCounts] = await Promise.all([
      supabase.from('proxies').select('assigned_to').in('assigned_to', userIds),
      supabase.from('vps').select('assigned_to').in('assigned_to', userIds),
    ]);

    const proxyMap = {};
    const vpsMap = {};
    (proxyCounts.data || []).forEach(p => {
      proxyMap[p.assigned_to] = (proxyMap[p.assigned_to] || 0) + 1;
    });
    (vpsCounts.data || []).forEach(v => {
      vpsMap[v.assigned_to] = (vpsMap[v.assigned_to] || 0) + 1;
    });

    const enriched = users.map(u => ({
      ...u,
      proxyCount: proxyMap[u.id] || 0,
      vpsCount: vpsMap[u.id] || 0,
    }));

    return res.json({ success: true, data: enriched });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

export const createUser = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
  async (req, res) => {
    try {
      const { name, username, password } = req.body;
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

      const { data, error } = await supabase
        .from('users')
        .insert({ name, username: username.toLowerCase(), password_hash: passwordHash, role: 'user' })
        .select('id, name, username, role, created_at')
        .single();

      if (error) {
        if (error.code === '23505') {
          return res.status(409).json({ success: false, error: 'Username already taken.' });
        }
        return res.status(400).json({ success: false, error: error.message });
      }

      return res.status(201).json({ success: true, data });
    } catch (err) {
      console.error('[createUser]', err);
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

export const resetUserPassword = [
  param('id').isUUID().withMessage('Invalid user ID'),
  body('newPassword').notEmpty().withMessage('New password is required'),
  validate,
  async (req, res) => {
    try {
      const { newPassword } = req.body;
      const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

      const { error } = await supabase
        .from('users')
        .update({ password_hash: passwordHash })
        .eq('id', req.params.id);

      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data: { message: 'Password updated.' } });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

export const getUserDetail = [
  param('id').isUUID().withMessage('Invalid user ID'),
  validate,
  async (req, res) => {
    try {
      const { data: user, error } = await supabase
        .from('users')
        .select('id, name, username, role, created_at')
        .eq('id', req.params.id)
        .single();

      if (error || !user) return res.status(404).json({ success: false, error: 'User not found.' });

      const [proxiesRes, vpsRes] = await Promise.all([
        supabase.from('proxies').select('*').eq('assigned_to', req.params.id),
        supabase.from('vps').select('*').eq('assigned_to', req.params.id),
      ]);

      return res.json({
        success: true,
        data: {
          user,
          proxies: proxiesRes.data || [],
          vps: vpsRes.data || [],
        },
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

export const deleteUser = [
  param('id').isUUID().withMessage('Invalid user ID'),
  validate,
  async (req, res) => {
    try {
      // Unassign resources first
      await Promise.all([
        supabase.from('proxies').update({ assigned_to: null }).eq('assigned_to', req.params.id),
        supabase.from('vps').update({ assigned_to: null }).eq('assigned_to', req.params.id),
      ]);

      const { error } = await supabase.from('users').delete().eq('id', req.params.id);
      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data: { message: 'User deleted.' } });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];

// ─── Renewals ─────────────────────────────────────────────────────────────────

export const getRenewals = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('renewal_requests')
      .select('*, users(id, name, username)')
      .order('requested_at', { ascending: false });

    if (error) return res.status(500).json({ success: false, error: error.message });
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};

export const completeRenewal = [
  param('id').isUUID().withMessage('Invalid renewal ID'),
  body('months').isInt({ min: 1, max: 12 }).withMessage('Months must be 1-12'),
  validate,
  async (req, res) => {
    try {
      const { months } = req.body;

      // Get renewal request
      const { data: renewal, error: rErr } = await supabase
        .from('renewal_requests')
        .select('*')
        .eq('id', req.params.id)
        .single();

      if (rErr || !renewal) {
        return res.status(404).json({ success: false, error: 'Renewal request not found.' });
      }

      // Get current due_date from the resource
      const table = renewal.resource_type === 'proxy' ? 'proxies' : 'vps';
      const { data: resource } = await supabase
        .from(table)
        .select('due_date')
        .eq('id', renewal.resource_id)
        .single();

      // Extend due date
      const currentDate = resource?.due_date ? new Date(resource.due_date) : new Date();
      if (currentDate < new Date()) currentDate.setTime(Date.now());
      currentDate.setMonth(currentDate.getMonth() + parseInt(months));
      const newDueDate = currentDate.toISOString().slice(0, 10);

      // Update resource
      await supabase
        .from(table)
        .update({ due_date: newDueDate, renewal_pending: false })
        .eq('id', renewal.resource_id);

      // Mark renewal done
      const { data: updated, error: uErr } = await supabase
        .from('renewal_requests')
        .update({
          status: 'done',
          renewed_at: new Date().toISOString(),
          extended_months: parseInt(months),
        })
        .eq('id', req.params.id)
        .select('*, users(id, name, username)')
        .single();

      if (uErr) return res.status(400).json({ success: false, error: uErr.message });
      return res.json({ success: true, data: { ...updated, newDueDate } });
    } catch (err) {
      console.error('[completeRenewal]', err);
      return res.status(500).json({ success: false, error: 'Server error.' });
    }
  },
];
