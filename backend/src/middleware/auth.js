import { verifyAccessToken as verifyJwt } from '../services/tokenService.js';

/**
 * Middleware to verify Bearer access token from Authorization header.
 * Sets req.user = { id, username, role } on success.
 */
export const verifyAccessToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'No access token provided.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyJwt(token);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Access token expired.' });
    }
    return res.status(401).json({ success: false, error: 'Invalid access token.' });
  }
};
