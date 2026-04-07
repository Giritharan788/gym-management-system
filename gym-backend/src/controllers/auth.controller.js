// ============================================
// AUTH CONTROLLER - AUTHENTICATION LOGIC
// ============================================

// Import required modules
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Organization = require('../models/Organization');
const { 
  generateAccessToken, 
  generateRefreshToken, 
  verifyRefreshToken 
} = require('../utils/tokenUtils');


// ============================================
// REGISTER - CREATE NEW USER ACCOUNT
// ============================================

/**
 * Register a new user
 * @route POST /api/auth/register
 * @access Public
 */
const register = async (req, res) => {
  try {
    // 1. Extract data from request body
    const { name, email, password, role, orgId, slug } = req.body;

    // 2. Validate required fields
    if (!name || !email || !password || !role || (!orgId && !slug)) {
      return res.status(400).json({
        status: 'error',
        message: 'All fields are required (name, email, password, role, orgId or slug)'
      });
    }

    // 2a. Security Check: Prevent arbitrary role assignment
    // Only 'member' role can be registered publicly
    if (role !== 'member') {
      return res.status(403).json({
        status: 'error',
        message: 'Public registration is restricted to member accounts only. Admins and Trainers must be created from the dashboard.'
      });
    }

    // 2b. Resolve slug to orgId if slug was provided
    let resolvedOrgId = orgId;
    if (slug && !orgId) {
      const org = await Organization.findBySlug(slug);
      if (!org) {
        return res.status(404).json({
          status: 'error',
          message: 'Organization not found'
        });
      }
      resolvedOrgId = org._id;
    }

    // 3. Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters long'
      });
    }

    // 4. Check if organization exists
    const organization = await Organization.findById(resolvedOrgId);
    if (!organization) {
      return res.status(404).json({
        status: 'error',
        message: 'Organization not found'
      });
    }

    // 5. Check if organization is active
    if (!organization.isActive) {
      return res.status(403).json({
        status: 'error',
        message: 'Organization is inactive'
      });
    }

    // 6. Check if email already exists in this organization
    const existingUser = await User.findOne({ email, orgId: resolvedOrgId });
    if (existingUser) {
      return res.status(409).json({
        status: 'error',
        message: 'Email already registered in this organization'
      });
    }

    // 7. Hash the password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 8. Create new user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      orgId: resolvedOrgId,
      isActive: true
    });

    // 9. Update organization member/trainer count
    if (role === 'member') {
      await organization.updateMemberCount(1);
    } else if (role === 'trainer') {
      await organization.updateTrainerCount(1);
    }

    // 10. Generate tokens
    const accessToken = generateAccessToken({
      userId: user._id,
      role: user.role,
      orgId: user.orgId
    });

    const refreshToken = generateRefreshToken({
      userId: user._id
    });

    // 11. Set refresh token in HTTP-only cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,      // Cannot be accessed by JavaScript
      secure: process.env.NODE_ENV === 'production',  // HTTPS only in production
      sameSite: 'strict',  // CSRF protection
      maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days in milliseconds
    });

    // 12. Send response (exclude password)
    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          orgId: user.orgId
        },
        accessToken
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Registration failed'
    });
  }
};


// ============================================
// LOGIN - AUTHENTICATE EXISTING USER
// ============================================

/**
 * Login an existing user
 * @route POST /api/auth/login
 * @access Public
 */
const login = async (req, res) => {
  try {
    // 1. Extract credentials from request body
    // Supports both slug-based and orgId-based login
    const { email, password, orgId, slug } = req.body;

    // 2. Validate required fields
    if (!email || !password || (!orgId && !slug)) {
      return res.status(400).json({
        status: 'error',
        message: 'Email, password, and either orgId or slug are required'
      });
    }

    // 3. Resolve slug to orgId if slug was provided
    let resolvedOrgId = orgId;
    if (slug && !orgId) {
      const org = await Organization.findBySlug(slug);
      if (!org) {
        return res.status(404).json({
          status: 'error',
          message: 'Organization not found. Please check your Gym ID.'
        });
      }
      if (!org.isActive) {
        return res.status(403).json({
          status: 'error',
          message: 'Organization is inactive.'
        });
      }
      resolvedOrgId = org._id;
    }

    // 4. Find user by email and orgId (explicitly include password field)
    const user = await User.findOne({ email, orgId: resolvedOrgId }).select('+password');

    // 4. Check if user exists
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
    }

    // 5. Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        status: 'error',
        message: 'Account is inactive. Please contact support.'
      });
    }

    // 6. Compare password with stored hash
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
    }

    // 7. Update last login timestamp
    await user.updateLastLogin();

    // 8. Generate tokens
    const accessToken = generateAccessToken({
      userId: user._id,
      role: user.role,
      orgId: user.orgId,
      isDemo: user.isDemo
    });

    const refreshToken = generateRefreshToken({
      userId: user._id
    });

    // 9. Set refresh token in HTTP-only cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    // 10. Send response (exclude password)
    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          orgId: user.orgId,
          isDemo: user.isDemo || false
        },
        accessToken
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Login failed'
    });
  }
};


// ============================================
// REFRESH TOKEN - GET NEW ACCESS TOKEN
// ============================================

/**
 * Refresh access token using refresh token
 * @route POST /api/auth/refresh
 * @access Public (requires valid refresh token in cookies)
 */
const refreshAccessToken = async (req, res) => {
  try {
    // 1. Get refresh token from cookies
    const refreshToken = req.cookies.refreshToken;

    // 2. Check if refresh token exists
    if (!refreshToken) {
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token not found. Please log in.'
      });
    }

    // 3. Verify refresh token
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
      return res.status(401).json({
        status: 'error',
        message: error.message
      });
    }

    // 4. Find user by ID from token
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // 5. Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        status: 'error',
        message: 'Account is inactive'
      });
    }

    // 6. Generate new access token with current user data
    const newAccessToken = generateAccessToken({
      userId: user._id,
      role: user.role,
      orgId: user.orgId,
      isDemo: user.isDemo
    });

    // 7. Send new access token
    res.status(200).json({
      status: 'success',
      message: 'Access token refreshed',
      data: {
        accessToken: newAccessToken
      }
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Token refresh failed'
    });
  }
};


// ============================================
// LOGOUT - CLEAR REFRESH TOKEN
// ============================================

/**
 * Logout user by clearing refresh token
 * @route POST /api/auth/logout
 * @access Private
 */
const logout = async (req, res) => {
  try {
    // Clear the refresh token cookie
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Logout failed'
    });
  }
};


// ============================================
// GET CURRENT USER - RETRIEVE LOGGED IN USER
// ============================================

/**
 * Get current logged-in user's information
 * @route GET /api/auth/me
 * @access Private
 */
const getCurrentUser = async (req, res) => {
  try {
    // req.user is set by auth middleware
    const user = await User.findById(req.user.userId).populate('orgId', 'gymName email');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization: user.orgId,
          isDemo: user.isDemo || false,
          createdAt: user.createdAt
        }
      }
    });

  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve user'
    });
  }
};


// ============================================
// EXPORT CONTROLLER FUNCTIONS
// ============================================

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  getCurrentUser
};