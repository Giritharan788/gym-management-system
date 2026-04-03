// ============================================
// DEMO PROTECTION MIDDLEWARE
// ============================================
// Intercepts destructive actions from demo users.
// Non-destructive writes (attendance, progress, etc.)
// are allowed so recruiters can test day-to-day flows.
// ============================================

const User = require('../models/User');

/**
 * Routes that are ALWAYS allowed even for demo users.
 * These represent day-to-day operational actions that
 * recruiters should be able to test freely.
 */
const ALLOWED_WRITE_PATTERNS = [
  // Attendance (check-in / check-out)
  { method: 'POST',  path: /\/api\/attendance/ },
  { method: 'PATCH', path: /\/api\/attendance/ },

  // Progress logging
  { method: 'POST',  path: /\/api\/progress/ },
  { method: 'PATCH', path: /\/api\/progress/ },

  // Auth operations (login, logout, refresh)
  { method: 'POST',  path: /\/api\/auth/ },
  { method: 'POST',  path: /\/api\/platform/ },

  // Announcements — allow creating (non-destructive)
  { method: 'POST',  path: /\/api\/announcements/ },
];

/**
 * HTTP methods considered destructive
 */
const DESTRUCTIVE_METHODS = ['DELETE', 'PUT', 'PATCH'];

/**
 * Check if a request matches an allowed write pattern
 */
function isAllowedWrite(method, path) {
  return ALLOWED_WRITE_PATTERNS.some(
    (pattern) => pattern.method === method && pattern.path.test(path)
  );
}

/**
 * Demo Protection Middleware
 * Must be placed AFTER authenticate middleware.
 *
 * Logic:
 *   1. If req.user doesn't exist or isDemo is not flagged, pass through.
 *   2. For GET/HEAD/OPTIONS, always pass through (read-only).
 *   3. For explicitly allowed write patterns, pass through.
 *   4. For DELETE requests, always block.
 *   5. For PUT/PATCH on sensitive routes (org settings, member deletion, etc.), block.
 *   6. For POST on non-allowed routes, block creation of new users/members/trainers.
 */
const demoProtection = async (req, res, next) => {
  try {
    // 1. Skip if no user context (public routes)
    if (!req.user) {
      return next();
    }

    // 2. Check if user is a demo user by looking up the DB
    //    (the isDemo flag may not be in the JWT for existing tokens)
    let isDemo = req.user.isDemo || false;

    if (!isDemo && req.user.userId) {
      const user = await User.findById(req.user.userId).select('isDemo').lean();
      if (user && user.isDemo) {
        isDemo = true;
        req.user.isDemo = true; // cache on request
      }
    }

    // 3. If not a demo user, pass through
    if (!isDemo) {
      return next();
    }

    const method = req.method.toUpperCase();
    const path = req.originalUrl || req.url;

    // 4. Read operations are always allowed
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      return next();
    }

    // 5. Check explicitly allowed write patterns
    if (isAllowedWrite(method, path)) {
      return next();
    }

    // 6. Block all DELETE requests for demo users
    if (method === 'DELETE') {
      return res.status(403).json({
        status: 'error',
        message: '🔒 Action disabled for Public Demo',
        isDemo: true
      });
    }

    // 7. Block destructive PUT/PATCH on sensitive routes
    if (DESTRUCTIVE_METHODS.includes(method)) {
      // Allow PATCH on attendance and progress (already handled above)
      // Block PATCH on org settings, user profiles, member/trainer deletion
      const sensitivePatterns = [
        /\/api\/organizations\/settings/,
        /\/api\/members\/.*\/status/,
        /\/api\/trainers\/.*\/status/,
        /\/api\/members\/.*\/assign/,
      ];

      const isSensitive = sensitivePatterns.some(p => p.test(path));

      if (isSensitive) {
        return res.status(403).json({
          status: 'error',
          message: '🔒 Action disabled for Public Demo',
          isDemo: true
        });
      }
    }

    // 8. Block creating new users/members/trainers (POST)
    if (method === 'POST') {
      const blockedCreatePatterns = [
        /\/api\/members$/,
        /\/api\/trainers$/,
        /\/api\/auth\/register$/,
      ];

      const isBlockedCreate = blockedCreatePatterns.some(p => p.test(path));

      if (isBlockedCreate) {
        return res.status(403).json({
          status: 'error',
          message: '🔒 Action disabled for Public Demo',
          isDemo: true
        });
      }
    }

    // 9. Everything else passes through
    next();
  } catch (error) {
    console.error('Demo protection middleware error:', error);
    // Don't block on middleware errors — fail open
    next();
  }
};

module.exports = demoProtection;
