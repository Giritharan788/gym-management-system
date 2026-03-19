// ============================================
// TRAINER CONTROLLER - TRAINER MANAGEMENT
// ============================================

// Import required modules
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Trainer = require('../models/Trainer');
const Member = require('../models/Member');
const Organization = require('../models/Organization');


// ============================================
// CREATE TRAINER
// ============================================

/**
 * Create a new trainer (creates User + Trainer profile)
 * @route POST /api/trainers
 * @access Private (Admin only)
 */
const createTrainer = async (req, res) => {
  try {
    const {
      // User data
      name,
      email,
      password,
      
      // Trainer data
      specialization,
      certifications,
      experience,
      bio,
      employmentType,
      joinDate,
      hourlyRate,
      maxMembers
    } = req.body;

    // Get orgId from authenticated user
    const orgId = req.user.orgId;

    // 1. Validate required fields
    if (!name || !email || !password || !specialization || !specialization.length) {
      return res.status(400).json({
        status: 'error',
        message: 'Required fields: name, email, password, specialization (array)'
      });
    }

    // 2. Check if organization exists
    const organization = await Organization.findById(orgId);
    if (!organization) {
      return res.status(404).json({
        status: 'error',
        message: 'Organization not found'
      });
    }

    // 3. Check if email already exists in this organization
    const existingUser = await User.findOne({ email, orgId });
    if (existingUser) {
      return res.status(409).json({
        status: 'error',
        message: 'Email already registered in this organization'
      });
    }

    // 4. Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 5. Create User
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'trainer',
      orgId,
      isActive: true
    });

    // 6. Create Trainer profile
    const trainer = await Trainer.create({
      userId: user._id,
      orgId,
      specialization: specialization || [],
      certifications: certifications || [],
      experience: experience || 0,
      bio: bio || '',
      employmentType: employmentType || 'full-time',
      joinDate: joinDate || Date.now(),
      hourlyRate: hourlyRate || null,
      maxMembers: maxMembers || 20,
      currentMembers: 0,
      isActive: true
    });

    // 7. Update organization trainer count
    await organization.updateTrainerCount(1);

    // 8. Populate trainer data for response
    const populatedTrainer = await Trainer.findById(trainer._id)
      .populate('userId', 'name email');

    // 9. Send response
    res.status(201).json({
      status: 'success',
      message: 'Trainer created successfully',
      data: {
        trainer: populatedTrainer
      }
    });

  } catch (error) {
    console.error('Create trainer error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create trainer',
      error: error.message
    });
  }
};


// ============================================
// GET ALL TRAINERS
// ============================================

/**
 * Get all trainers in the organization
 * @route GET /api/trainers
 * @access Private (Admin/Trainer)
 */
const getAllTrainers = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    // Query parameters for filtering
    const {
      specialization,
      employmentType,
      availableOnly,
      page = 1,
      limit = 10
    } = req.query;

    // Build query
    let query = { orgId, isActive: true };

    // Filter by specialization
    if (specialization) {
      query.specialization = specialization;
    }

    // Filter by employment type
    if (employmentType) {
      query.employmentType = employmentType;
    }

    // Filter by availability (trainers with capacity)
    if (availableOnly === 'true') {
      query.$expr = { $lt: ['$currentMembers', '$maxMembers'] };
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query with pagination
    const trainers = await Trainer.find(query)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination metadata
    const totalTrainers = await Trainer.countDocuments(query);

    res.status(200).json({
      status: 'success',
      data: {
        trainers,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalTrainers / parseInt(limit)),
          totalTrainers,
          trainersPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all trainers error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve trainers',
      error: error.message
    });
  }
};


// ============================================
// GET SINGLE TRAINER
// ============================================

/**
 * Get a single trainer by ID
 * @route GET /api/trainers/:id
 * @access Private (Admin/Trainer themselves)
 */
const getTrainerById = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // Find trainer
    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true })
      .populate('userId', 'name email createdAt');

    if (!trainer) {
      return res.status(404).json({
        status: 'error',
        message: 'Trainer not found'
      });
    }

    // Authorization check: Trainers can only view their own profile
    if (userRole === 'trainer' && trainer.userId._id.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only view your own profile'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        trainer
      }
    });

  } catch (error) {
    console.error('Get trainer by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve trainer',
      error: error.message
    });
  }
};


// ============================================
// GET TRAINER'S ASSIGNED MEMBERS
// ============================================

/**
 * Get members assigned to a specific trainer
 * @route GET /api/trainers/:id/members
 * @access Private (Admin/Trainer themselves)
 */
const getTrainerMembers = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // 1. Find trainer
    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true })
      .populate('userId', 'name email');

    if (!trainer) {
      return res.status(404).json({
        status: 'error',
        message: 'Trainer not found'
      });
    }

    // 2. Authorization check
    if (userRole === 'trainer' && trainer.userId._id.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only view your own assigned members'
      });
    }

    // 3. Find members assigned to this trainer
    const members = await Member.find({
      assignedTrainerId: trainer.userId._id,
      orgId,
      isActive: true
    })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      data: {
        trainer: {
          id: trainer._id,
          name: trainer.userId.name,
          currentMembers: trainer.currentMembers,
          maxMembers: trainer.maxMembers,
          availableCapacity: trainer.availableCapacity
        },
        members,
        count: members.length
      }
    });

  } catch (error) {
    console.error('Get trainer members error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve trainer members',
      error: error.message
    });
  }
};


// ============================================
// UPDATE TRAINER
// ============================================

/**
 * Update trainer information
 * @route PATCH /api/trainers/:id
 * @access Private (Admin only)
 */
const updateTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;

    const {
      specialization,
      certifications,
      experience,
      bio,
      employmentType,
      hourlyRate,
      maxMembers
    } = req.body;

    // 1. Find trainer
    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true });

    if (!trainer) {
      return res.status(404).json({
        status: 'error',
        message: 'Trainer not found'
      });
    }

    // 2. Validate maxMembers if being changed
    if (maxMembers !== undefined && maxMembers < trainer.currentMembers) {
      return res.status(400).json({
        status: 'error',
        message: `Cannot set max members below current assigned members (${trainer.currentMembers})`
      });
    }

    // 3. Update fields
    if (specialization !== undefined) trainer.specialization = specialization;
    if (certifications !== undefined) trainer.certifications = certifications;
    if (experience !== undefined) trainer.experience = experience;
    if (bio !== undefined) trainer.bio = bio;
    if (employmentType !== undefined) trainer.employmentType = employmentType;
    if (hourlyRate !== undefined) trainer.hourlyRate = hourlyRate;
    if (maxMembers !== undefined) trainer.maxMembers = maxMembers;

    // 4. Save changes
    await trainer.save();

    // 5. Populate and return updated trainer
    const updatedTrainer = await Trainer.findById(trainer._id)
      .populate('userId', 'name email');

    res.status(200).json({
      status: 'success',
      message: 'Trainer updated successfully',
      data: {
        trainer: updatedTrainer
      }
    });

  } catch (error) {
    console.error('Update trainer error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update trainer',
      error: error.message
    });
  }
};


// ============================================
// DELETE TRAINER (Soft Delete)
// ============================================

/**
 * Delete trainer (soft delete)
 * @route DELETE /api/trainers/:id
 * @access Private (Admin only)
 */
const deleteTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;

    // 1. Find trainer
    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true });

    if (!trainer) {
      return res.status(404).json({
        status: 'error',
        message: 'Trainer not found'
      });
    }

    // 2. Check if trainer has assigned members
    if (trainer.currentMembers > 0) {
      return res.status(400).json({
        status: 'error',
        message: `Cannot delete trainer. ${trainer.currentMembers} members are currently assigned. Please reassign them first.`,
        currentMembers: trainer.currentMembers
      });
    }

    // 3. Soft delete trainer
    trainer.isActive = false;
    await trainer.save();

    // 4. Soft delete associated user
    const user = await User.findById(trainer.userId);
    if (user) {
      user.isActive = false;
      await user.save();
    }

    // 5. Update organization trainer count
    const organization = await Organization.findById(orgId);
    if (organization) {
      await organization.updateTrainerCount(-1);
    }

    res.status(200).json({
      status: 'success',
      message: 'Trainer deleted successfully'
    });

  } catch (error) {
    console.error('Delete trainer error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete trainer',
      error: error.message
    });
  }
};


// ============================================
// GET TRAINER STATISTICS
// ============================================

/**
 * Get trainer statistics for the organization
 * @route GET /api/trainers/stats
 * @access Private (Admin only)
 */
const getTrainerStats = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    const stats = await Trainer.getStats(orgId);

    res.status(200).json({
      status: 'success',
      data: stats
    });

  } catch (error) {
    console.error('Get trainer stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve trainer statistics',
      error: error.message
    });
  }
};


// ============================================
// EXPORT CONTROLLER FUNCTIONS
// ============================================

module.exports = {
  createTrainer,
  getAllTrainers,
  getTrainerById,
  getTrainerMembers,
  updateTrainer,
  deleteTrainer,
  getTrainerStats
};