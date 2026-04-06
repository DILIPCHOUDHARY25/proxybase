import { validationResult } from 'express-validator';

/**
 * Middleware to check express-validator results.
 * If there are errors, return 400 with the first error message.
 * Call this after your validation chain in a route.
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: errors.array()[0].msg,
    });
  }
  next();
};
