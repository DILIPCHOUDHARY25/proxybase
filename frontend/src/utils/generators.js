const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghjkmnpqrstuvwxyz';
const NUMS = '23456789';
const SYMS = '@#!$%';
const SLUG_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

const pick = (str, n) =>
  Array.from({ length: n }, () => str[Math.floor(Math.random() * str.length)]).join('');

/**
 * Generate a username from a full name.
 * e.g., "John Smith" → "john_x4p2"
 */
export const genUsername = (name) => {
  const base = name.trim().split(' ')[0].toLowerCase().replace(/[^a-z]/g, '').slice(0, 10);
  const suffix = pick(SLUG_CHARS, 4);
  return `${base}_${suffix}`;
};

/**
 * Generate a secure random password.
 * Format: 2 upper + 4 lower + 2 nums + 1 sym, shuffled.
 */
export const genPassword = () => {
  const chars = pick(UPPER, 2) + pick(LOWER, 4) + pick(NUMS, 2) + pick(SYMS, 1);
  return chars.split('').sort(() => Math.random() - 0.5).join('');
};

/**
 * Calculate password strength (0-4).
 */
export const passwordStrength = (pwd) => {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return Math.min(score, 4);
};

export const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
export const strengthColors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#10b981'];
