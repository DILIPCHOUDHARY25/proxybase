/**
 * Middleware to restrict routes to admin users only.
 * Must be used AFTER auth.js (verifyAccessToken) middleware.
 */
export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: 'Forbidden. Admin access required.',
    });
  }
  next();
};
