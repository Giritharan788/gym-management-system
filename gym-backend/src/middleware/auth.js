// ============================================
// AUTH MIDDLEWARE - TOKEN VERIFICATION
// ============================================

// Import token utility functions
const { verifyAccessToken } = require('../utils/tokenUtils');


// ============================================
// AUTHENTICATE MIDDLEWARE
// ============================================

/**
 * Middleware to verify JWT access token
 * Protects routes from unauthorized access
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const authenticate = async (req, res, next) => {
  try {
    // 1. Get token from Authorization header
    const authHeader = req.headers.authorization;

    // 2. Check if Authorization header exists
    if (!authHeader) {
      return res.status(401).json({
        status: 'error',
        message: 'Access token is required. Please log in.'
      });
    }

    // 3. Check if header follows "Bearer <token>" format
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid token format. Use: Bearer <token>'
      });
    }

    // 4. Extract the token (remove "Bearer " prefix)
    const token = authHeader.substring(7); // "Bearer ".length = 7

    // 5. Check if token exists after "Bearer "
    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Access token is missing'
      });
    }

    // 6. Verify the token
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      return res.status(401).json({
        status: 'error',
        message: error.message
      });
    }

    // 7. Add user information to request object
    req.user = {
      userId: decoded.userId,
      role: decoded.role,
      orgId: decoded.orgId,
      isDemo: decoded.isDemo || false
    };

    // 7.5 Automatic Tenant Isolation Check
    // If the request body or params explicitly contain an orgId, verify it matches the user's token
    if (req.body.orgId && req.body.orgId !== req.user.orgId) {
      return res.status(403).json({ status: 'error', message: 'Tenant mismatch: Cannot access data from a different organization' });
    }
    if (req.params.orgId && req.params.orgId !== req.user.orgId) {
      return res.status(403).json({ status: 'error', message: 'Tenant mismatch: Cannot access data from a different organization' });
    }

    // 8. Continue to next middleware or route handler
    next();

  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Authentication failed'
    });
  }
};


// ============================================
// AUTHORIZE MIDDLEWARE (Role-Based)
// ============================================

/**
 * Middleware to check if user has required role(s)
 * Must be used AFTER authenticate middleware
 * 
 * @param {Array} allowedRoles - Array of roles allowed to access the route
 * @returns {Function} - Express middleware function
 * 
 * @example
 * router.get('/admin-only', authenticate, authorize(['admin']), controller);
 * router.get('/staff', authenticate, authorize(['admin', 'trainer']), controller);
 */
const authorize = (allowedRoles) => {
  return (req, res, next) => {
    try {
      // 1. Check if req.user exists (set by authenticate middleware)
      if (!req.user) {
        return res.status(401).json({
          status: 'error',
          message: 'Authentication required'
        });
      }

      // 2. Check if user's role is in allowedRoles array
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          status: 'error',
          message: `Access denied. Required role(s): ${allowedRoles.join(', ')}`,
          userRole: req.user.role
        });
      }

      // 3. User has required role, continue
      next();

    } catch (error) {
      console.error('Authorization error:', error);
      return res.status(500).json({
        status: 'error',
        message: 'Authorization failed'
      });
    }
  };
};


// ============================================
// OPTIONAL: Check Tenant Middleware
// ============================================

/**
 * Middleware to ensure requests are scoped to user's organization
 * Prevents cross-tenant data access
 * Must be used AFTER authenticate middleware
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const checkTenant = (req, res, next) => {
  try {
    // 1. Ensure user is authenticated
    if (!req.user || !req.user.orgId) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required'
      });
    }

    // 2. If request body contains orgId, verify it matches user's orgId
    if (req.body.orgId && req.body.orgId !== req.user.orgId.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot access data from different organization'
      });
    }

    // 3. If route params contain orgId, verify it matches
    if (req.params.orgId && req.params.orgId !== req.user.orgId.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot access data from different organization'
      });
    }

    // 4. Continue
    next();

  } catch (error) {
    console.error('Tenant check error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Tenant verification failed'
    });
  }
};


// ============================================
// EXPORT MIDDLEWARE FUNCTIONS
// ============================================

module.exports = {
  authenticate,
  authorize,
  checkTenant
};