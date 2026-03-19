// ============================================
// ANALYTICS CONTROLLER - DASHBOARD STATISTICS
// ============================================

// Import required modules
const mongoose = require('mongoose')
const User = require('../models/User');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');
const Attendance = require('../models/Attendance');
const ProgressLog = require('../models/ProgressLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const Organization = require('../models/Organization');


// ============================================
// GET DASHBOARD OVERVIEW
// ============================================

/**
 * Get high-level dashboard statistics
 * @route GET /api/analytics/dashboard
 * @access Private (Admin only)
 */
const getDashboardOverview = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const orgObjectId = new mongoose.Types.ObjectId(orgId)

    // Get counts
    const totalMembers = await Member.countDocuments({ orgId, isActive: true });
    const totalTrainers = await Trainer.countDocuments({ orgId, isActive: true });
    
    // Get today's attendance
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = await Attendance.countDocuments({ orgId, date: today });
    
    // Currently in gym
    const currentlyInGym = await Attendance.countDocuments({
      orgId,
      date: today,
      checkOutTime: null
    });

    // Membership status breakdown
    const membershipStatus = await Member.aggregate([
  { $match: { orgId: orgObjectId, isActive: true } },
  { $group: { _id: '$membershipStatus', count: { $sum: 1 } } }
])

    // Expiring memberships (next 7 days)
    const expiringDate = new Date();
    expiringDate.setDate(expiringDate.getDate() + 7);
    const expiringMemberships = await Member.countDocuments({
      orgId,
      isActive: true,
      membershipStatus: 'active',
      subscriptionEnd: { $gte: new Date(), $lte: expiringDate }
    });

    // Recent activity count (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentAttendance = await Attendance.countDocuments({
      orgId,
      date: { $gte: sevenDaysAgo.toISOString().split('T')[0] }
    });

    res.status(200).json({
      status: 'success',
      data: {
        overview: {
          totalMembers,
          totalTrainers,
          todayAttendance,
          currentlyInGym,
          expiringMemberships
        },
        membershipStatus: membershipStatus.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        recentActivity: {
          attendanceLastWeek: recentAttendance
        }
      }
    });

  } catch (error) {
    console.error('Get dashboard overview error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve dashboard data',
      error: error.message
    });
  }
};


// ============================================
// GET ATTENDANCE STATISTICS
// ============================================

/**
 * Get attendance analytics
 * @route GET /api/analytics/attendance
 * @access Private (Admin only)
 */
const getAttendanceAnalytics = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const { days = 30 } = req.query;

    // Calculate date range
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    const startDateStr = startDate.toISOString().split('T')[0];

    // Get attendance stats
    const stats = await Attendance.getStats(orgId, startDateStr, endDate);

    // Daily attendance count
    const dailyAttendance = await Attendance.aggregate([
      {
        $match: {
          orgId,
          date: { $gte: startDateStr, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$date',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Peak hours (most check-ins by hour)
    const peakHours = await Attendance.aggregate([
      {
        $match: {
          orgId,
          date: { $gte: startDateStr, $lte: endDate }
        }
      },
      {
        $project: {
          hour: { $substr: ['$checkInTime', 0, 2] }
        }
      },
      {
        $group: {
          _id: '$hour',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        summary: stats,
        dailyAttendance,
        peakHours
      }
    });

  } catch (error) {
    console.error('Get attendance analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve attendance analytics',
      error: error.message
    });
  }
};


// ============================================
// GET MEMBER ANALYTICS
// ============================================

/**
 * Get member-related analytics
 * @route GET /api/analytics/members
 * @access Private (Admin only)
 */
const getMemberAnalytics = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    // Total members by status
   const membersByStatus = await Member.aggregate([
  { 
    $match: { 
      orgId: new mongoose.Types.ObjectId(String(orgId)), 
      isActive: true 
    } 
  },
  { $group: { _id: '$membershipStatus', count: { $sum: 1 } } }
])
    // Members by membership type
    const membersByType = await Member.aggregate([
      { $match: { orgId, isActive: true } },
      { $group: { _id: '$membershipType', count: { $sum: 1 } } }
    ]);

    // New members (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const newMembers = await Member.countDocuments({
      orgId,
      isActive: true,
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Members without assigned trainer
    const unassignedMembers = await Member.countDocuments({
      orgId,
      isActive: true,
      assignedTrainerId: null
    });

    // Average attendance per member (last 30 days)
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    const attendanceData = await Attendance.aggregate([
      {
        $match: {
          orgId,
          date: { $gte: startDate.toISOString().split('T')[0] }
        }
      },
      {
        $group: {
          _id: '$memberId',
          visits: { $sum: 1 }
        }
      }
    ]);

    const avgAttendance = attendanceData.length > 0
      ? (attendanceData.reduce((sum, m) => sum + m.visits, 0) / attendanceData.length).toFixed(1)
      : 0;

    res.status(200).json({
      status: 'success',
      data: {
        membersByStatus: membersByStatus.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        membersByType: membersByType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        newMembers,
        unassignedMembers,
        avgAttendancePerMember: parseFloat(avgAttendance)
      }
    });

  } catch (error) {
    console.error('Get member analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve member analytics',
      error: error.message
    });
  }
};


// ============================================
// GET TRAINER ANALYTICS
// ============================================

/**
 * Get trainer-related analytics
 * @route GET /api/analytics/trainers
 * @access Private (Admin only)
 */
const getTrainerAnalytics = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    // Get trainer stats using model method
    const trainerStats = await Trainer.getStats(orgId);

    // Top trainers by member count
    const topTrainers = await Trainer.find({ orgId, isActive: true })
      .populate('userId', 'name')
      .sort({ currentMembers: -1 })
      .limit(5)
      .select('userId currentMembers maxMembers specialization');

    res.status(200).json({
      status: 'success',
      data: {
        summary: trainerStats,
        topTrainers
      }
    });

  } catch (error) {
    console.error('Get trainer analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve trainer analytics',
      error: error.message
    });
  }
};


// ============================================
// GET REVENUE ANALYTICS
// ============================================

/**
 * Get revenue projections and analytics
 * @route GET /api/analytics/revenue
 * @access Private (Admin only)
 */
const getRevenueAnalytics = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    // Define membership prices (you can make this configurable)
    const prices = {
      monthly: 50,
      quarterly: 135,  // 10% discount
      yearly: 480      // 20% discount
    };

    // Get active members by type
    const membersByType = await Member.aggregate([
      {
        $match: {
          orgId,
          isActive: true,
          membershipStatus: 'active'
        }
      },
      {
        $group: {
          _id: '$membershipType',
          count: { $sum: 1 }
        }
      }
    ]);

    // Calculate monthly recurring revenue
    let monthlyRevenue = 0;
    membersByType.forEach(item => {
      const type = item._id;
      const count = item.count;
      
      if (type === 'monthly') {
        monthlyRevenue += count * prices.monthly;
      } else if (type === 'quarterly') {
        monthlyRevenue += count * (prices.quarterly / 3);
      } else if (type === 'yearly') {
        monthlyRevenue += count * (prices.yearly / 12);
      }
    });

    // Projected annual revenue
    const annualRevenue = monthlyRevenue * 12;

    // Members expiring this month (potential renewals)
    const endOfMonth = new Date();
    endOfMonth.setMonth(endOfMonth.getMonth() + 1, 0);
    const expiringThisMonth = await Member.countDocuments({
      orgId,
      isActive: true,
      subscriptionEnd: {
        $gte: new Date(),
        $lte: endOfMonth
      }
    });

    res.status(200).json({
      status: 'success',
      data: {
        monthlyRecurringRevenue: Math.round(monthlyRevenue),
        projectedAnnualRevenue: Math.round(annualRevenue),
        membershipBreakdown: membersByType.reduce((acc, item) => {
          acc[item._id] = {
            count: item.count,
            price: prices[item._id] || 0
          };
          return acc;
        }, {}),
        expiringThisMonth,
        potentialRenewalRevenue: expiringThisMonth * prices.monthly
      }
    });

  } catch (error) {
    console.error('Get revenue analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve revenue analytics',
      error: error.message
    });
  }
};


// ============================================
// GET ACTIVITY FEED
// ============================================

/**
 * Get recent activity feed for dashboard
 * @route GET /api/analytics/activity-feed
 * @access Private (Admin only)
 */
const getActivityFeed = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const { limit = 10 } = req.query;

    // Get recent activities from different sources
    const recentMembers = await Member.find({ orgId, isActive: true })
      .populate('userId', 'name')
      .sort({ createdAt: -1 })
      .limit(3)
      .select('userId createdAt');

    const recentWorkoutPlans = await WorkoutPlan.find({ orgId, isActive: true })
      .populate('trainerId', 'name')
      .populate('memberId')
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name' } })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('trainerId memberId planName createdAt');

    const recentProgress = await ProgressLog.find({ orgId })
      .populate('memberId')
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name' } })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('memberId weight createdAt');

    // Combine and format activities
    const activities = [];

    recentMembers.forEach(member => {
      activities.push({
        type: 'member_joined',
        message: `${member.userId.name} joined the gym`,
        timestamp: member.createdAt
      });
    });

    recentWorkoutPlans.forEach(plan => {
      activities.push({
        type: 'workout_plan_created',
        message: `${plan.trainerId.name} created workout plan for ${plan.memberId.userId.name}`,
        timestamp: plan.createdAt
      });
    });

    recentProgress.forEach(log => {
      activities.push({
        type: 'progress_logged',
        message: `${log.memberId.userId.name} logged progress: ${log.weight}kg`,
        timestamp: log.createdAt
      });
    });

    // Sort by timestamp
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.status(200).json({
      status: 'success',
      data: {
        activities: activities.slice(0, parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get activity feed error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve activity feed',
      error: error.message
    });
  }
};




// ============================================
// EXPORT CONTROLLER FUNCTIONS
// ============================================

module.exports = {
  getDashboardOverview,
  getAttendanceAnalytics,
  getMemberAnalytics,
  getTrainerAnalytics,
  getRevenueAnalytics,
  getActivityFeed
};