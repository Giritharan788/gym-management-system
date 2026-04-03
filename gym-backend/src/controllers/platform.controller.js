// ============================================
// PLATFORM CONTROLLER - SUPER ADMIN OPERATIONS
// ============================================
// Completely isolated from normal auth/org flows.
// Uses the SuperAdmin model, not the User model.
// ============================================

const bcrypt = require('bcryptjs');
const SuperAdmin = require('../models/SuperAdmin');
const Organization = require('../models/Organization');
const User = require('../models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken
} = require('../utils/tokenUtils');


// ============================================
// SUPER ADMIN LOGIN
// ============================================

/**
 * Authenticate a Super Admin
 * @route POST /api/platform/login
 * @access Public
 */
const platformLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password are required'
      });
    }

    // Find super admin (include password)
    const admin = await SuperAdmin.findOne({ email }).select('+password');

    if (!admin) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
    }

    // Compare password
    const isValid = await bcrypt.compare(password, admin.password);
    if (!isValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
    }

    // Update last login
    await admin.updateLastLogin();

    // Generate tokens — role = 'superadmin', no orgId
    const accessToken = generateAccessToken({
      userId: admin._id,
      role: 'superadmin'
    });

    const refreshToken = generateRefreshToken({
      userId: admin._id
    });

    // Set refresh token cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(200).json({
      status: 'success',
      message: 'Platform login successful',
      data: {
        user: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: 'superadmin'
        },
        accessToken
      }
    });
  } catch (error) {
    console.error('Platform login error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Login failed',
      error: error.message
    });
  }
};


// ============================================
// SUPER ADMIN REFRESH TOKEN
// ============================================

/**
 * Refresh a Super Admin access token
 * @route POST /api/platform/refresh
 * @access Public (requires refresh token cookie)
 */
const platformRefresh = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token not found. Please log in.'
      });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      return res.status(401).json({
        status: 'error',
        message: err.message
      });
    }

    // Look up in SuperAdmin collection specifically
    const admin = await SuperAdmin.findById(decoded.userId);
    if (!admin) {
      return res.status(404).json({
        status: 'error',
        message: 'Super admin not found'
      });
    }

    const newAccessToken = generateAccessToken({
      userId: admin._id,
      role: 'superadmin'
    });

    res.status(200).json({
      status: 'success',
      message: 'Access token refreshed',
      data: { accessToken: newAccessToken }
    });
  } catch (error) {
    console.error('Platform refresh error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Token refresh failed',
      error: error.message
    });
  }
};


// ============================================
// SUPER ADMIN LOGOUT
// ============================================

/**
 * @route POST /api/platform/logout
 * @access Private (superadmin)
 */
const platformLogout = async (req, res) => {
  try {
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
    console.error('Platform logout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Logout failed',
      error: error.message
    });
  }
};


// ============================================
// GET CURRENT SUPER ADMIN
// ============================================

/**
 * @route GET /api/platform/me
 * @access Private (superadmin)
 */
const platformMe = async (req, res) => {
  try {
    const admin = await SuperAdmin.findById(req.user.userId);

    if (!admin) {
      return res.status(404).json({
        status: 'error',
        message: 'Super admin not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        user: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: 'superadmin',
          createdAt: admin.createdAt
        }
      }
    });
  } catch (error) {
    console.error('Platform me error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve super admin',
      error: error.message
    });
  }
};


// ============================================
// GET ALL ORGANIZATIONS (Platform Overview)
// ============================================

/**
 * Fetch every organization with owner details and member counts.
 * @route GET /api/platform/organizations
 * @access Private (superadmin)
 */
const getAllOrganizations = async (req, res) => {
  try {
    const organizations = await Organization.find({})
      .sort({ createdAt: -1 })
      .lean();

    // For each org, find its admin (owner) user
    const enriched = await Promise.all(
      organizations.map(async (org) => {
        const owner = await User.findOne({ orgId: org._id, role: 'admin' })
          .select('name email lastLogin')
          .lean();

        // Get real-time counts
        const totalMembers = await User.countDocuments({ orgId: org._id, role: 'member' });
        const totalTrainers = await User.countDocuments({ orgId: org._id, role: 'trainer' });

        return {
          id: org._id,
          gymName: org.gymName,
          slug: org.slug,
          email: org.email,
          phone: org.phone,
          isActive: org.isActive,
          isDemo: org.isDemo || false,
          totalMembers,
          totalTrainers,
          owner: owner
            ? { name: owner.name, email: owner.email, lastLogin: owner.lastLogin }
            : null,
          createdAt: org.createdAt,
          updatedAt: org.updatedAt
        };
      })
    );

    res.status(200).json({
      status: 'success',
      data: {
        organizations: enriched,
        total: enriched.length
      }
    });
  } catch (error) {
    console.error('Get all organizations error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch organizations',
      error: error.message
    });
  }
};


// ============================================
// TOGGLE ORGANIZATION STATUS (Suspend/Activate)
// ============================================

/**
 * Toggle isActive for an organization
 * @route PATCH /api/platform/organizations/:id/toggle-status
 * @access Private (superadmin)
 */
const toggleOrganizationStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const org = await Organization.findById(id);
    if (!org) {
      return res.status(404).json({
        status: 'error',
        message: 'Organization not found'
      });
    }

    org.isActive = !org.isActive;
    await org.save();

    res.status(200).json({
      status: 'success',
      message: `Organization ${org.isActive ? 'activated' : 'suspended'} successfully`,
      data: {
        id: org._id,
        gymName: org.gymName,
        isActive: org.isActive
      }
    });
  } catch (error) {
    console.error('Toggle org status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to toggle organization status',
      error: error.message
    });
  }
};


// ============================================
// EXPORT
// ============================================

module.exports = {
  platformLogin,
  platformRefresh,
  platformLogout,
  platformMe,
  getAllOrganizations,
  toggleOrganizationStatus
};
