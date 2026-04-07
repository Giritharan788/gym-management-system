// ============================================
// DEMO PROTECTION MIDDLEWARE
// ============================================
// Placed AFTER authenticate on destructive routes.
// Blocks demo users from modifying seed data.
// Non-destructive writes (attendance, progress, etc.)
// are allowed because those routes simply don't
// include this middleware.
// ============================================

const User = require('../models/User');

/**
 * Demo Protection Middleware
 * Must be placed AFTER authenticate middleware in the route chain.
 *
 * Usage:
 *   router.delete('/:id', authenticate, demoProtection, authorize(['admin']), handler);
 *
 * Logic:
 *   1. If req.user doesn't exist, pass through (shouldn't happen after authenticate).
 *   2. Check isDemo from the JWT first (fast path).
 *   3. If not in JWT, fall back to a DB lookup (handles old tokens).
 *   4. If user is a demo user, block with 403.
 *   5. Otherwise, pass through.
 */
const demoProtection = async (req, res, next) => {
  try {
    // 1. Skip if no user context (shouldn't happen — authenticate runs first)
    if (!req.user) {
      return next();
    }

    // 2. Fast path: check JWT-embedded flag
    let isDemo = req.user.isDemo || false;

    // 3. Fallback: check DB if flag isn't in JWT (old tokens before isDemo was added)
    if (!isDemo && req.user.userId) {
      const user = await User.findById(req.user.userId).select('isDemo').lean();
      if (user && user.isDemo) {
        isDemo = true;
        req.user.isDemo = true; // cache on request
      }
    }

    // 4. If not a demo user, pass through
    if (!isDemo) {
      return next();
    }

    // 5. Block the request
    return res.status(403).json({
      status: 'error',
      message: 'Changes are disabled to preserve the demo data for everyone.',
      isDemo: true
    });

  } catch (error) {
    console.error('Demo protection middleware error:', error);
    // Security middleware MUST fail closed
    return res.status(500).json({
      status: 'error',
      message: 'Unable to verify demo protection status'
    });
  }
};

module.exports = demoProtection;
