// ============================================
// TRAINER CONTROLLER - TRAINER MANAGEMENT
// ============================================

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Trainer = require('../models/Trainer');
const Member = require('../models/Member');
const Organization = require('../models/Organization');

// ============================================
// CREATE TRAINER
// ============================================

const createTrainer = async (req, res) => {
  try {
    const {
      name, email, password,
      specialization, certifications, experience,
      bio, employmentType, joinDate, hourlyRate, maxMembers
    } = req.body;

    const orgId = req.user.orgId;

    if (!name || !email || !password || !specialization || !specialization.length) {
      return res.status(400).json({
        status: 'error',
        message: 'Required fields: name, email, password, specialization (array)'
      });
    }

    const organization = await Organization.findById(orgId);
    if (!organization) {
      return res.status(404).json({ status: 'error', message: 'Organization not found' });
    }

    const existingUser = await User.findOne({ email, orgId });
    if (existingUser) {
      return res.status(409).json({ status: 'error', message: 'Email already registered in this organization' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Auto-generate trainer code (4-digit, starting from 1000)
    const lastTrainer = await Trainer.findOne({ orgId, trainerCode: { $ne: null } })
      .sort({ trainerCode: -1 });
    const trainerCode = lastTrainer?.trainerCode ? lastTrainer.trainerCode + 1 : 1000;

    const user = await User.create({
      name, email,
      password: hashedPassword,
      role: 'trainer',
      orgId,
      isActive: true
    });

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
      trainerCode,
      isActive: true
    });

    await organization.updateTrainerCount(1);

    const populatedTrainer = await Trainer.findById(trainer._id)
      .populate('userId', 'name email');

    res.status(201).json({
      status: 'success',
      message: 'Trainer created successfully',
      data: { trainer: populatedTrainer }
    });

  } catch (error) {
    console.error('Create trainer error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create trainer' });
  }
};

// ============================================
// GET ALL TRAINERS
// ============================================

const getAllTrainers = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const { specialization, employmentType, availableOnly, page = 1, limit = 10 } = req.query;

    let query = { orgId, isActive: true };
    if (specialization) query.specialization = specialization;
    if (employmentType) query.employmentType = employmentType;
    if (availableOnly === 'true') query.$expr = { $lt: ['$currentMembers', '$maxMembers'] };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const trainers = await Trainer.find(query)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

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
    res.status(500).json({ status: 'error', message: 'Failed to retrieve trainers' });
  }
};

// ============================================
// GET SINGLE TRAINER
// ============================================

const getTrainerById = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true })
      .populate('userId', 'name email createdAt');

    if (!trainer) {
      return res.status(404).json({ status: 'error', message: 'Trainer not found' });
    }

    if (userRole === 'trainer' && trainer.userId._id.toString() !== userId) {
      return res.status(403).json({ status: 'error', message: 'You can only view your own profile' });
    }

    res.status(200).json({ status: 'success', data: { trainer } });

  } catch (error) {
    console.error('Get trainer by ID error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve trainer' });
  }
};

// ============================================
// GET TRAINER'S ASSIGNED MEMBERS
// ============================================

const getTrainerMembers = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true })
      .populate('userId', 'name email');

    if (!trainer) {
      return res.status(404).json({ status: 'error', message: 'Trainer not found' });
    }

    if (userRole === 'trainer' && trainer.userId._id.toString() !== userId) {
      return res.status(403).json({ status: 'error', message: 'You can only view your own assigned members' });
    }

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
    res.status(500).json({ status: 'error', message: 'Failed to retrieve trainer members' });
  }
};

// ============================================
// UPDATE TRAINER
// ============================================

const updateTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;

    const {
      // User fields — new additions
      name,
      email,
      password,
      // Trainer profile fields — existing
      specialization, certifications, experience,
      bio, employmentType, hourlyRate, maxMembers
    } = req.body;

    // 1. Find trainer profile
    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true });
    if (!trainer) {
      return res.status(404).json({ status: 'error', message: 'Trainer not found' });
    }

    // 2. Validate maxMembers
    if (maxMembers !== undefined && maxMembers < trainer.currentMembers) {
      return res.status(400).json({
        status: 'error',
        message: `Cannot set max members below current assigned members (${trainer.currentMembers})`
      });
    }

    // 3. Update the linked User document if name, email or password provided
    // We find the User by the trainer's userId reference
    const user = await User.findById(trainer.userId);
    if (user) {
      if (name) user.name = name

      // If email is changing, check it's not already taken by someone else in this org
      if (email && email !== user.email) {
        const emailTaken = await User.findOne({ email, orgId, _id: { $ne: user._id } })
        if (emailTaken) {
          return res.status(409).json({
            status: 'error',
            message: 'Email already registered in this organization'
          })
        }
        user.email = email
      }

      // Password is optional — only update if provided
      // Always hash it before saving, never store plain text
      if (password) {
        user.password = await bcrypt.hash(password, 10)
      }

      await user.save()
    }

    // 4. Update trainer profile fields
    if (specialization !== undefined) trainer.specialization = specialization;
    if (certifications !== undefined) trainer.certifications = certifications;
    if (experience !== undefined) trainer.experience = experience;
    if (bio !== undefined) trainer.bio = bio;
    if (employmentType !== undefined) trainer.employmentType = employmentType;
    if (hourlyRate !== undefined) trainer.hourlyRate = hourlyRate;
    if (maxMembers !== undefined) trainer.maxMembers = maxMembers;

    await trainer.save();

    const updatedTrainer = await Trainer.findById(trainer._id)
      .populate('userId', 'name email');

    res.status(200).json({
      status: 'success',
      message: 'Trainer updated successfully',
      data: { trainer: updatedTrainer }
    });

  } catch (error) {
    console.error('Update trainer error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update trainer' });
  }
};

// ============================================
// DELETE TRAINER
// ============================================

const deleteTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;

    const trainer = await Trainer.findOne({ _id: id, orgId, isActive: true });
    if (!trainer) {
      return res.status(404).json({ status: 'error', message: 'Trainer not found' });
    }

    if (trainer.currentMembers > 0) {
      return res.status(400).json({
        status: 'error',
        message: `Cannot delete trainer. ${trainer.currentMembers} members are currently assigned. Please reassign them first.`,
        currentMembers: trainer.currentMembers
      });
    }

    trainer.isActive = false;
    await trainer.save();

    const user = await User.findById(trainer.userId);
    if (user) {
      user.isActive = false;
      await user.save();
    }

    const organization = await Organization.findById(orgId);
    if (organization) await organization.updateTrainerCount(-1);

    res.status(200).json({ status: 'success', message: 'Trainer deleted successfully' });

  } catch (error) {
    console.error('Delete trainer error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete trainer' });
  }
};

// ============================================
// GET TRAINER STATS
// ============================================

const getTrainerStats = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const stats = await Trainer.getStats(orgId);
    res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    console.error('Get trainer stats error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve trainer statistics' });
  }
};

module.exports = {
  createTrainer,
  getAllTrainers,
  getTrainerById,
  getTrainerMembers,
  updateTrainer,
  deleteTrainer,
  getTrainerStats
};