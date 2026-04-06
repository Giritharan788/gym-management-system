// ============================================
// WORKOUT PLAN CONTROLLER - WORKOUT MANAGEMENT
// ============================================

// Import required modules
const WorkoutPlan = require('../models/WorkoutPlan');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');
const Organization = require('../models/Organization');
const { sendWorkoutPlanEmail } = require('../utils/emailService');
const { sendWorkoutPlanPush } = require('../utils/pushService');


// ============================================
// CREATE WORKOUT PLAN
// ============================================

/**
 * Create a new workout plan
 * @route POST /api/workout-plans
 * @access Private (Trainer only)
 */
const createWorkoutPlan = async (req, res) => {
  try {
    const {
      memberId,
      planName,
      days,
      generalNotes
    } = req.body;

    const orgId = req.user.orgId;
    const trainerId = req.user.userId;

    // 1. Validate required fields
    if (!memberId || !planName || !days || days.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Required fields: memberId, planName, days (at least one day)'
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

    // 3. Check if trainer is assigned to this member (required for trainer)
    if (!member.assignedTrainerId || member.assignedTrainerId.toString() !== trainerId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only create workout plans for members assigned to you'
      });
    }

    // 4. Validate days array
    if (!Array.isArray(days) || days.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Days must be a non-empty array'
      });
    }

    // Validate each day has required fields
    for (let day of days) {
      if (!day.dayNumber || !day.dayName || !day.workout) {
        return res.status(400).json({
          status: 'error',
          message: 'Each day must have dayNumber, dayName, and workout'
        });
      }
    }

    // 5. Create workout plan
    const workoutPlan = await WorkoutPlan.create({
      memberId,
      trainerId,
      orgId,
      planName,
      days,
      generalNotes: generalNotes || '',
      isActive: true,
      lastUpdatedAt: Date.now()
    });

    // 6. Deactivate any previous active plans for this member
    await WorkoutPlan.updateMany(
      {
        memberId,
        _id: { $ne: workoutPlan._id },
        isActive: true
      },
      { isActive: false }
    );

    // 7. Populate and return
    const populatedPlan = await WorkoutPlan.findById(workoutPlan._id)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name email');

    // Fire-and-forget: email the assigned member
    (async () => {
      try {
        const memberEmail = populatedPlan.memberId?.userId?.email;
        const memberName = populatedPlan.memberId?.userId?.name;
        const trainerName = populatedPlan.trainerId?.name;
        if (memberEmail) {
          const org = await Organization.findById(orgId).select('gymName');
          await sendWorkoutPlanEmail(memberEmail, {
            memberName: memberName || 'Member',
            planName,
            totalDays: days.length,
            trainerName: trainerName || 'Your Trainer',
            gymName: org?.gymName || 'Your Gym'
          });
        }
      } catch (emailErr) {
        console.error('Workout plan email notification error:', emailErr.message);
      }
    })();

    // Fire-and-forget: push notification to the member
    const memberUserId = populatedPlan.memberId?.userId?._id;
    if (memberUserId) {
      sendWorkoutPlanPush(memberUserId, {
        planName,
        totalDays: days.length,
        trainerName: populatedPlan.trainerId?.name || 'Your Trainer'
      });
    }

    res.status(201).json({
      status: 'success',
      message: 'Workout plan created successfully',
      data: {
        workoutPlan: populatedPlan
      }
    });

  } catch (error) {
    console.error('Create workout plan error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create workout plan',
      error: error.message
    });
  }
};


// ============================================
// GET ALL WORKOUT PLANS
// ============================================

/**
 * Get all workout plans with optional filters
 * @route GET /api/workout-plans
 * @access Private (Admin/Trainer)
 */
const getAllWorkoutPlans = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    const {
      memberId,
      activeOnly = 'true',
      page = 1,
      limit = 10
    } = req.query;

    // Build query
    let query = { orgId };

    // Filter by active status
    if (activeOnly === 'true') {
      query.isActive = true;
    }

    // Filter by member
    if (memberId) {
      query.memberId = memberId;
    }

    // If trainer role, only show plans they created
    if (userRole === 'trainer') {
      query.trainerId = userId;
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    const plans = await WorkoutPlan.find(query)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalPlans = await WorkoutPlan.countDocuments(query);

    res.status(200).json({
      status: 'success',
      data: {
        plans,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalPlans / parseInt(limit)),
          totalPlans,
          plansPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all workout plans error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve workout plans',
      error: error.message
    });
  }
};


// ============================================
// GET SINGLE WORKOUT PLAN
// ============================================

/**
 * Get a single workout plan by ID
 * @route GET /api/workout-plans/:id
 * @access Private (Admin/Trainer/Member themselves)
 */
const getWorkoutPlanById = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // Find plan
    const plan = await WorkoutPlan.findOne({ _id: id, orgId })
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name email');

    if (!plan) {
      return res.status(404).json({
        status: 'error',
        message: 'Workout plan not found'
      });
    }

    // Authorization check
    // Members can only view their own plans
    if (userRole === 'member') {
      const member = await Member.findOne({ userId, orgId });
      if (!member || plan.memberId._id.toString() !== member._id.toString()) {
        return res.status(403).json({
          status: 'error',
          message: 'You can only view your own workout plan'
        });
      }
    }

    // Trainers can only view plans they created
    if (userRole === 'trainer' && plan.trainerId._id.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only view workout plans you created'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        plan
      }
    });

  } catch (error) {
    console.error('Get workout plan by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve workout plan',
      error: error.message
    });
  }
};


// ============================================
// GET MEMBER'S ACTIVE WORKOUT PLAN
// ============================================

/**
 * Get active workout plan for a specific member
 * @route GET /api/workout-plans/member/:memberId
 * @access Private (Admin/Trainer/Member themselves)
 */
const getMemberActivePlan = async (req, res) => {
  try {
    const { memberId } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // 1. Find member
    const member = await Member.findOne({ _id: memberId, orgId });

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Member not found'
      });
    }

    // 2. Authorization check
    if (userRole === 'member') {
      const userMember = await Member.findOne({ userId, orgId });
      if (!userMember || userMember._id.toString() !== memberId) {
        return res.status(403).json({
          status: 'error',
          message: 'You can only view your own workout plan'
        });
      }
    }

    // 3. Get active plan
    const plan = await WorkoutPlan.findActivePlanByMember(memberId);

    if (!plan) {
      return res.status(404).json({
        status: 'error',
        message: 'No active workout plan found for this member'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        plan
      }
    });

  } catch (error) {
    console.error('Get member active plan error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve workout plan',
      error: error.message
    });
  }
};


// ============================================
// GET MY WORKOUT PLAN (Member views own)
// ============================================

/**
 * Get logged-in member's active workout plan
 * @route GET /api/workout-plans/my-plan
 * @access Private (Member role)
 */
const getMyWorkoutPlan = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orgId = req.user.orgId;

    // 1. Find member profile
    const member = await Member.findOne({ userId, orgId, isActive: true });

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Member profile not found'
      });
    }

    // 2. Get active plan
    const plan = await WorkoutPlan.findActivePlanByMember(member._id);

    if (!plan) {
      return res.status(404).json({
        status: 'error',
        message: 'No active workout plan assigned to you yet'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        plan
      }
    });

  } catch (error) {
    console.error('Get my workout plan error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve your workout plan',
      error: error.message
    });
  }
};


// ============================================
// UPDATE WORKOUT PLAN
// ============================================

/**
 * Update a workout plan
 * @route PATCH /api/workout-plans/:id
 * @access Private (Trainer who created it only)
 */
const updateWorkoutPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const trainerId = req.user.userId;

    const {
      planName,
      days,
      generalNotes
    } = req.body;

    // 1. Find plan
    const plan = await WorkoutPlan.findOne({ _id: id, orgId });

    if (!plan) {
      return res.status(404).json({
        status: 'error',
        message: 'Workout plan not found'
      });
    }

    // 2. Authorization check - only creator can update
    if (plan.trainerId.toString() !== trainerId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only update workout plans you created'
      });
    }

    // 3. Update fields
    if (planName !== undefined) plan.planName = planName;
    if (generalNotes !== undefined) plan.generalNotes = generalNotes;

    if (days !== undefined) {
      // Validate days array
      if (!Array.isArray(days) || days.length === 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Days must be a non-empty array'
        });
      }

      // Validate each day
      for (let day of days) {
        if (!day.dayNumber || !day.dayName || !day.workout) {
          return res.status(400).json({
            status: 'error',
            message: 'Each day must have dayNumber, dayName, and workout'
          });
        }
      }

      plan.days = days;
    }

    // 4. Update lastUpdatedAt
    plan.lastUpdatedAt = Date.now();

    // 5. Save changes
    await plan.save();

    // 6. Populate and return
    const updatedPlan = await WorkoutPlan.findById(plan._id)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('trainerId', 'name email');

    res.status(200).json({
      status: 'success',
      message: 'Workout plan updated successfully',
      data: {
        plan: updatedPlan
      }
    });

  } catch (error) {
    console.error('Update workout plan error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update workout plan',
      error: error.message
    });
  }
};


// ============================================
// DELETE WORKOUT PLAN
// ============================================

/**
 * Delete a workout plan (soft delete)
 * @route DELETE /api/workout-plans/:id
 * @access Private (Admin/Trainer who created it)
 */
const deleteWorkoutPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    // 1. Find plan
    const plan = await WorkoutPlan.findOne({ _id: id, orgId });

    if (!plan) {
      return res.status(404).json({
        status: 'error',
        message: 'Workout plan not found'
      });
    }

    // 2. Authorization check
    let canDelete = false;

    // Admin can delete any plan
    if (userRole === 'admin') {
      canDelete = true;
    }
    // Trainer can delete plans they created
    else if (userRole === 'trainer' && plan.trainerId.toString() === userId) {
      canDelete = true;
    }

    if (!canDelete) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only delete workout plans you created'
      });
    }

    // 3. Soft delete (deactivate)
    await plan.deactivate();

    res.status(200).json({
      status: 'success',
      message: 'Workout plan deleted successfully'
    });

  } catch (error) {
    console.error('Delete workout plan error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete workout plan',
      error: error.message
    });
  }
};


// ============================================
// EXPORT CONTROLLER FUNCTIONS
// ============================================

module.exports = {
  createWorkoutPlan,
  getAllWorkoutPlans,
  getWorkoutPlanById,
  getMemberActivePlan,
  getMyWorkoutPlan,
  updateWorkoutPlan,
  deleteWorkoutPlan
};