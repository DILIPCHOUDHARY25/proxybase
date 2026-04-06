/**
 * Format a date string to a readable format.
 * e.g., "2026-04-30" → "Apr 30, 2026"
 */
export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

/**
 * Get days remaining until a due date.
 * Returns a number (can be negative if past due).
 */
export const daysLeft = (dateStr) => {
  if (!dateStr) return null;
  const due = new Date(dateStr);
  const now = new Date();
  const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  return diff;
};

/**
 * Get proxy/VPS status based on due_date and renewal_pending.
 */
export const getStatus = (dueDate, renewalPending) => {
  if (renewalPending) return 'pending';
  if (!dueDate) return 'active';
  const days = daysLeft(dueDate);
  if (days < 0) return 'expired';
  if (days <= 14) return 'expiring';
  return 'active';
};

/**
 * Format price.
 */
export const formatPrice = (price) => {
  if (!price || price === 0) return null;
  return `$${parseFloat(price).toFixed(2)}/mo`;
};
