// ============================================
// PROGRESS LOG CONTROLLER - PROGRESS TRACKING
// ============================================

// Import required modules
const ProgressLog = require('../models/ProgressLog');
const Member = require('../models/Member');
const User = require('../models/User');
const Organization = require('../models/Organization');
const { sendProgressLogEmail } = require('../utils/emailService');
const { sendProgressLogPush } = require('../utils/pushService');


// ============================================
// CREATE PROGRESS LOG
// ============================================

/**
 * Create a new progress log entry
 * @route POST /api/progress
 * @access Private (Admin/Trainer/Member)
 */
const createProgressLog = async (req, res) => {
  try {
    const {
      memberId,
      date,
      weight,
      measurements,
      trainerNotes,
      memberNotes
    } = req.body;

    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // 1. Validate required fields
    if (!memberId || !weight) {
      return res.status(400).json({
        status: 'error',
        message: 'Member ID and weight are required'
      });
    }

    // 2. Find member
    const member = await Member.findOne({
      _id: memberId,
      orgId,
      isActive: true
    });

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Member not found'
      });
    }

    // 3. Authorization check
    // Members can only log for themselves
    if (userRole === 'member' && member.userId.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only create progress logs for yourself'
      });
    }

    // 4. Determine trainerId
    let trainerId = null;
    if (userRole === 'trainer') {
      trainerId = userId; // Trainer is logging
    }
    // If member is logging, trainerId remains null

    // 5. Create progress log
    const progressLog = await ProgressLog.create({
      memberId,
      orgId,
      trainerId,
      date: date || Date.now(),
      weight,
      measurements: measurements || {},
      trainerNotes: userRole === 'trainer' || userRole === 'admin' ? (trainerNotes || '') : '',
      memberNotes: userRole === 'member' ? (memberNotes || '') : ''
    });

    // 6. Populate and return
    const populatedLog = await ProgressLog.findById(progressLog._id)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name');

    // 7. Notify assigned trainer when a MEMBER logs progress
    if (userRole === 'member' && member.assignedTrainerId) {
      const memberName = populatedLog.memberId?.userId?.name || 'A member';
      const logDate = progressLog.date;

      // Fire-and-forget: email + push to trainer
      (async () => {
        try {
          const [trainerUser, org] = await Promise.all([
            User.findById(member.assignedTrainerId).select('name email'),
            Organization.findById(orgId).select('gymName')
          ]);

          if (trainerUser?.email) {
            await sendProgressLogEmail(trainerUser.email, {
              trainerName: trainerUser.name || 'Trainer',
              memberName,
              weight,
              date: logDate,
              gymName: org?.gymName || 'Your Gym'
            });
          }
        } catch (emailErr) {
          console.error('Progress log email notification error:', emailErr.message);
        }
      })();

      // Push notification to trainer
      sendProgressLogPush(member.assignedTrainerId, { memberName, weight });
    }

    res.status(201).json({
      status: 'success',
      message: 'Progress log created successfully',
      data: {
        progressLog: populatedLog
      }
    });

  } catch (error) {
    console.error('Create progress log error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create progress log',
      error: error.message
    });
  }
};


// ============================================
// GET ALL PROGRESS LOGS
// ============================================

/**
 * Get all progress logs with optional filters
 * @route GET /api/progress
 * @access Private (Admin/Trainer)
 */
const getAllProgressLogs = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    const {
      memberId,
      startDate,
      endDate,
      page = 1,
      limit = 20
    } = req.query;

    // Build query
    let query = { orgId };

    // Filter by member
    if (memberId) {
      query.memberId = memberId;
    }

    if (userRole === 'trainer') {
      const assignedMembers = await Member.find({
        assignedTrainerId: userId,
        orgId,
        isActive: true
      }).select('_id')

      query.memberId = { $in: assignedMembers.map(m => m._id) }
    }

    // Filter by date range
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    const logs = await ProgressLog.find(query)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name')
      .sort({ date: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalLogs = await ProgressLog.countDocuments(query);

    res.status(200).json({
      status: 'success',
      data: {
        logs,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalLogs / parseInt(limit)),
          totalLogs,
          logsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all progress logs error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve progress logs',
      error: error.message
    });
  }
};


// ============================================
// GET SINGLE PROGRESS LOG
// ============================================

/**
 * Get a single progress log by ID
 * @route GET /api/progress/:id
 * @access Private (Admin/Trainer/Member themselves)
 */
const getProgressLogById = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // Find log
    const log = await ProgressLog.findOne({ _id: id, orgId })
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name');

    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Progress log not found'
      });
    }

    // Authorization check
    // Members can only view their own logs
    if (userRole === 'member' && log.memberId.userId._id.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only view your own progress logs'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        log
      }
    });

  } catch (error) {
    console.error('Get progress log by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve progress log',
      error: error.message
    });
  }
};


// ============================================
// GET MEMBER PROGRESS HISTORY
// ============================================

/**
 * Get progress history for a specific member
 * @route GET /api/progress/member/:memberId
 * @access Private (Admin/Trainer/Member themselves)
 */
const getMemberProgress = async (req, res) => {
  try {
    const { memberId } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;
    const { limit = 30 } = req.query;

    // 1. Find member
    const member = await Member.findOne({ _id: memberId, orgId });

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Member not found'
      });
    }

    // 2. Authorization check
    // Members can only view their own progress
    if (userRole === 'member' && member.userId.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only view your own progress'
      });
    }

    // 3. Get progress logs
    const logs = await ProgressLog.findByMember(memberId, parseInt(limit));

    // 4. Get latest log
    const latestLog = logs.length > 0 ? logs[0] : null;

    // 5. Calculate differences if there are at least 2 logs
    let differences = null;
    if (logs.length >= 2) {
      const currentLog = logs[0];
      const previousLog = logs[1];

      differences = {
        weight: currentLog.getWeightDifference(previousLog),
        measurements: currentLog.getMeasurementDifferences(previousLog)
      };
    }

    res.status(200).json({
      status: 'success',
      data: {
        member: {
          id: member._id,
          name: member.userId ? member.userId.name : 'Unknown'
        },
        totalLogs: logs.length,
        latestLog,
        differences,
        logs
      }
    });

  } catch (error) {
    console.error('Get member progress error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve member progress',
      error: error.message
    });
  }
};


// ============================================
// GET MY PROGRESS (Member views own)
// ============================================

/**
 * Get logged-in member's own progress history
 * @route GET /api/progress/my-progress
 * @access Private (Member role)
 */
const getMyProgress = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orgId = req.user.orgId;
    const { limit = 30 } = req.query;

    // 1. Find member profile by userId
    const member = await Member.findOne({ userId, orgId, isActive: true });

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Member profile not found'
      });
    }

    // 2. Get progress logs
    const logs = await ProgressLog.findByMember(member._id, parseInt(limit));

    // 3. Calculate differences
    let differences = null;
    if (logs.length >= 2) {
      differences = {
        weight: logs[0].getWeightDifference(logs[1]),
        measurements: logs[0].getMeasurementDifferences(logs[1])
      };
    }

    res.status(200).json({
      status: 'success',
      data: {
        totalLogs: logs.length,
        latestLog: logs[0] || null,
        differences,
        logs
      }
    });

  } catch (error) {
    console.error('Get my progress error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve your progress',
      error: error.message
    });
  }
};


// ============================================
// GET PROGRESS ANALYTICS
// ============================================

/**
 * Get detailed analytics for a member's progress
 * @route GET /api/progress/analytics/:memberId
 * @access Private (Admin/Trainer/Member themselves)
 */
const getProgressAnalytics = async (req, res) => {
  try {
    const { memberId } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;
    const { startDate, endDate } = req.query;

    // 1. Find member
    const member = await Member.findOne({ _id: memberId, orgId });

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Member not found'
      });
    }

    // 2. Authorization check
    if (userRole === 'member' && member.userId.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only view your own analytics'
      });
    }

    // 3. Get analytics
    const analytics = await ProgressLog.getAnalytics(memberId, startDate, endDate);

    res.status(200).json({
      status: 'success',
      data: analytics
    });

  } catch (error) {
    console.error('Get progress analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve progress analytics',
      error: error.message
    });
  }
};


// ============================================
// UPDATE PROGRESS LOG
// ============================================

/**
 * Update a progress log entry
 * @route PATCH /api/progress/:id
 * @access Private (Admin/Trainer who created it/Member who created it)
 */
const updateProgressLog = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    const {
      weight,
      measurements,
      trainerNotes,
      memberNotes
    } = req.body;

    // 1. Find log
    const log = await ProgressLog.findOne({ _id: id, orgId });

    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Progress log not found'
      });
    }

    // 2. Authorization check
    // Trainers can only update logs they created
    if (userRole === 'trainer' && log.trainerId?.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only update logs you created'
      });
    }

    // Members can only update their own logs (where trainerId is null)
    if (userRole === 'member') {
      const member = await Member.findById(log.memberId);
      if (member.userId.toString() !== userId || log.trainerId !== null) {
        return res.status(403).json({
          status: 'error',
          message: 'You can only update your own self-logged entries'
        });
      }
    }

    // 3. Update fields
    if (weight !== undefined) log.weight = weight;
    if (measurements !== undefined) {
      log.measurements = {
        ...log.measurements,
        ...measurements
      };
    }

    // Update notes based on role
    if (userRole === 'trainer') {
      if (trainerNotes !== undefined) log.trainerNotes = trainerNotes;
    }
    if (userRole === 'member') {
      if (memberNotes !== undefined) log.memberNotes = memberNotes;
    }

    // 4. Save changes
    await log.save();

    // 5. Populate and return
    const updatedLog = await ProgressLog.findById(log._id)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name');

    res.status(200).json({
      status: 'success',
      message: 'Progress log updated successfully',
      data: {
        log: updatedLog
      }
    });

  } catch (error) {
    console.error('Update progress log error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update progress log',
      error: error.message
    });
  }
};


// ============================================
// DELETE PROGRESS LOG
// ============================================

/**
 * Delete a progress log entry
 * @route DELETE /api/progress/:id
 * @access Private (Admin/Trainer who created it/Member who created it)
 */
const deleteProgressLog = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // 1. Find log
    const log = await ProgressLog.findOne({ _id: id, orgId });

    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Progress log not found'
      });
    }

    // 2. Authorization check
    let canDelete = false;

    // Admin can delete any log
    if (userRole === 'admin') {
      canDelete = true;
    }
    // Trainer can delete logs they created
    else if (userRole === 'trainer' && log.trainerId?.toString() === userId) {
      canDelete = true;
    }
    // Member can delete self-logged entries (where trainerId is null)
    else if (userRole === 'member') {
      const member = await Member.findById(log.memberId);
      if (member && member.userId.toString() === userId && log.trainerId === null) {
        canDelete = true;
      }
    }

    if (!canDelete) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only delete logs you created'
      });
    }

    // 3. Delete log
    await ProgressLog.findByIdAndDelete(id);

    res.status(200).json({
      status: 'success',
      message: 'Progress log deleted successfully'
    });

  } catch (error) {
    console.error('Delete progress log error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete progress log',
      error: error.message
    });
  }
};


// ============================================
// ADD TRAINER COMMENT ON PROGRESS LOG
// ============================================

/**
 * Add or update a trainer comment on a progress log
 * @route PATCH /api/progress/:id/comment
 * @access Private (Trainer only)
 */
const addTrainerComment = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userId = req.user.userId;
    const { trainerNotes } = req.body;

    if (!trainerNotes || trainerNotes.trim() === '') {
      return res.status(400).json({
        status: 'error',
        message: 'Comment text is required'
      });
    }

    // 1. Find the progress log
    const log = await ProgressLog.findOne({ _id: id, orgId });
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Progress log not found'
      });
    }

    // 2. Verify the trainer is assigned to this member
    const member = await Member.findById(log.memberId);
    if (!member || !member.assignedTrainerId || member.assignedTrainerId.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only comment on progress logs of your assigned members'
      });
    }

    // 3. Update the trainerNotes
    log.trainerNotes = trainerNotes.trim();
    await log.save();

    // 4. Populate and return
    const updatedLog = await ProgressLog.findById(log._id)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: { path: 'userId', select: 'name email' }
      })
      .populate('trainerId', 'name');

    res.status(200).json({
      status: 'success',
      message: 'Comment added successfully',
      data: { log: updatedLog }
    });

  } catch (error) {
    console.error('Add trainer comment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to add comment',
      error: error.message
    });
  }
};


// ============================================
// EXPORT CONTROLLER FUNCTIONS
// ============================================

module.exports = {
  createProgressLog,
  getAllProgressLogs,
  getProgressLogById,
  getMemberProgress,
  getMyProgress,
  getProgressAnalytics,
  updateProgressLog,
  deleteProgressLog,
  addTrainerComment
};