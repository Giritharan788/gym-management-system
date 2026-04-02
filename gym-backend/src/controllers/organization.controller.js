// ============================================
// ORGANIZATION CONTROLLER - ONBOARDING & SETTINGS
// ============================================

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Organization = require('../models/Organization');
const User = require('../models/User');
const Otp = require('../models/Otp');
const {
  generateAccessToken,
  generateRefreshToken
} = require('../utils/tokenUtils');


// ============================================
// CREATE ORGANIZATION (Public Onboarding)
// ============================================

/**
 * Register a new gym organization + first admin user
 * Uses a Mongoose transaction for atomicity
 * @route POST /api/organizations
 * @access Public
 */
const createOrganization = async (req, res) => {
  let session = null;
  try {
    const {
      gymName,
      slug,          // optional — auto-generated if not provided
      ownerName,
      email,
      phone,
      address,
      // Admin details
      adminName,
      adminEmail,
      adminPassword,
      otp
    } = req.body;

    // 1. Validate required fields
    if (!gymName || !ownerName || !email || !phone || !adminName || !adminEmail || !adminPassword || otp === undefined || otp === '') {
      return res.status(400).json({
        status: 'error',
        message: 'Required fields: gymName, ownerName, email, phone, adminName, adminEmail, adminPassword, otp'
      });
    }

    // 2. Validate admin password length
    if (adminPassword.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Admin password must be at least 8 characters long'
      });
    }

    // 3. Verify email OTP (before any registration transaction)
    const adminEmailNorm = String(adminEmail).toLowerCase().trim();
    const otpString = String(otp).trim();
    const latestOtp = await Otp.findOne({ email: adminEmailNorm }).sort({ createdAt: -1 });

    if (!latestOtp || latestOtp.otp !== otpString) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid or expired verification code'
      });
    }

    await Otp.deleteOne({ _id: latestOtp._id });

    session = await mongoose.startSession();
    session.startTransaction();

    // 4. Check if organization email already exists
    const existingOrg = await Organization.findOne({ email });
    if (existingOrg) {
      await session.abortTransaction();
      return res.status(409).json({
        status: 'error',
        message: 'An organization with this email already exists'
      });
    }

    // 5. Generate or validate slug
    let finalSlug;
    if (slug) {
      // User provided a custom slug — check uniqueness
      const slugExists = await Organization.findOne({ slug: slug.toLowerCase() });
      if (slugExists) {
        await session.abortTransaction();
        return res.status(409).json({
          status: 'error',
          message: 'This slug is already taken. Please choose another.'
        });
      }
      finalSlug = slug.toLowerCase();
    } else {
      // Auto-generate unique slug from gym name
      finalSlug = await Organization.generateUniqueSlug(gymName);
    }

    // 6. Create organization (within transaction)
    const [organization] = await Organization.create([{
      gymName,
      slug: finalSlug,
      ownerName,
      email,
      phone,
      address: address || {
        street: 'Not provided',
        city: 'Not provided',
        state: 'Not provided',
        zipCode: '000000',
        country: 'India'
      },
      totalMembers: 0,
      totalTrainers: 0,
      isActive: true
    }], { session });

    // 7. Check if admin email already exists (across all orgs)
    const existingUser = await User.findOne({ email: adminEmail, orgId: organization._id });
    if (existingUser) {
      await session.abortTransaction();
      return res.status(409).json({
        status: 'error',
        message: 'This admin email is already registered'
      });
    }

    // 8. Hash admin password
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    // 9. Create admin user (within transaction)
    const [adminUser] = await User.create([{
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      orgId: organization._id,
      isActive: true
    }], { session });

    // 10. Commit transaction
    await session.commitTransaction();

    // 11. Generate tokens for immediate login
    const accessToken = generateAccessToken({
      userId: adminUser._id,
      role: adminUser.role,
      orgId: organization._id
    });

    const refreshToken = generateRefreshToken({
      userId: adminUser._id
    });

    // 12. Set refresh token cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    // 13. Send response
    res.status(201).json({
      status: 'success',
      message: 'Organization created successfully! You can now log in.',
      data: {
        organization: {
          id: organization._id,
          gymName: organization.gymName,
          slug: organization.slug,
          email: organization.email
        },
        user: {
          id: adminUser._id,
          name: adminUser.name,
          email: adminUser.email,
          role: adminUser.role,
          orgId: organization._id
        },
        accessToken
      }
    });

  } catch (error) {
    if (session) {
      await session.abortTransaction();
    }
    console.error('Create organization error:', error);

    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({
        status: 'error',
        message: messages.join('. ')
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Failed to create organization',
      error: error.message
    });
  } finally {
    if (session) {
      session.endSession();
    }
  }
};


// ============================================
// CHECK SLUG AVAILABILITY (Public)
// ============================================

/**
 * Check if a slug is available
 * @route GET /api/organizations/check-slug/:slug
 * @access Public
 */
const checkSlugAvailability = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug || slug.length < 3) {
      return res.status(400).json({
        status: 'error',
        message: 'Slug must be at least 3 characters long'
      });
    }

    // Validate slug format
    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (!slugRegex.test(slug.toLowerCase())) {
      return res.status(400).json({
        status: 'error',
        message: 'Slug can only contain lowercase letters, numbers, and hyphens',
        available: false
      });
    }

    const existing = await Organization.findOne({ slug: slug.toLowerCase() });

    res.status(200).json({
      status: 'success',
      data: {
        slug: slug.toLowerCase(),
        available: !existing
      }
    });

  } catch (error) {
    console.error('Check slug error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to check slug availability',
      error: error.message
    });
  }
};


// ============================================
// GET ORGANIZATION SETTINGS (Admin Only)
// ============================================

/**
 * Get the current organization's settings
 * @route GET /api/organizations/settings
 * @access Private (Admin only)
 */
const getOrganizationSettings = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    const organization = await Organization.findById(orgId);

    if (!organization) {
      return res.status(404).json({
        status: 'error',
        message: 'Organization not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        organization: {
          id: organization._id,
          gymName: organization.gymName,
          slug: organization.slug,
          ownerName: organization.ownerName,
          email: organization.email,
          phone: organization.phone,
          address: organization.address,
          settings: organization.settings,
          totalMembers: organization.totalMembers,
          totalTrainers: organization.totalTrainers,
          isActive: organization.isActive,
          createdAt: organization.createdAt,
          updatedAt: organization.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Get org settings error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve organization settings',
      error: error.message
    });
  }
};


// ============================================
// UPDATE ORGANIZATION SETTINGS (Admin Only)
// ============================================

/**
 * Update the current organization's settings
 * @route PATCH /api/organizations/settings
 * @access Private (Admin only)
 */
const updateOrganizationSettings = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const { gymName, slug, ownerName, phone, address } = req.body;

    const organization = await Organization.findById(orgId);

    if (!organization) {
      return res.status(404).json({
        status: 'error',
        message: 'Organization not found'
      });
    }

    // Update gymName
    if (gymName !== undefined) {
      organization.gymName = gymName;
    }

    // Update slug (with uniqueness check)
    if (slug !== undefined && slug !== organization.slug) {
      const slugLower = slug.toLowerCase();

      // Validate slug format
      const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      if (!slugRegex.test(slugLower)) {
        return res.status(400).json({
          status: 'error',
          message: 'Slug can only contain lowercase letters, numbers, and hyphens'
        });
      }

      // Check uniqueness
      const existingSlug = await Organization.findOne({
        slug: slugLower,
        _id: { $ne: orgId }
      });
      if (existingSlug) {
        return res.status(409).json({
          status: 'error',
          message: 'This slug is already taken by another organization'
        });
      }

      organization.slug = slugLower;
    }

    // Update other fields
    if (ownerName !== undefined) organization.ownerName = ownerName;
    if (phone !== undefined) organization.phone = phone;
    if (address !== undefined) {
      organization.address = {
        ...organization.address.toObject(),
        ...address
      };
    }

    await organization.save();

    res.status(200).json({
      status: 'success',
      message: 'Organization settings updated successfully',
      data: {
        organization: {
          id: organization._id,
          gymName: organization.gymName,
          slug: organization.slug,
          ownerName: organization.ownerName,
          email: organization.email,
          phone: organization.phone,
          address: organization.address,
          updatedAt: organization.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Update org settings error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({
        status: 'error',
        message: messages.join('. ')
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Failed to update organization settings',
      error: error.message
    });
  }
};


// ============================================
// EXPORT CONTROLLER FUNCTIONS
// ============================================

module.exports = {
  createOrganization,
  checkSlugAvailability,
  getOrganizationSettings,
  updateOrganizationSettings
};
