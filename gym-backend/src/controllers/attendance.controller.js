// ============================================
// ATTENDANCE CONTROLLER - CHECK-IN MANAGEMENT
// ============================================

// Import required modules
const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const User = require('../models/User');
// const kioskCheckInOut = require('./attendance.controller').kioskCheckInOut;


// ============================================
// CHECK IN MEMBER (Admin marks attendance)
// ============================================

/**
 * Check in a member at reception
 * @route POST /api/attendance/check-in
 * @access Private (Admin/Trainer only)
 */
const checkInMember = async (req, res) => {
  try {
    const { memberId } = req.body;
    const orgId = req.user.orgId;
    const adminId = req.user.userId;

    // 1. Validate required fields
    if (!memberId) {
      return res.status(400).json({
        status: 'error',
        message: 'Member ID is required'
      });
    }

    // 2. Find member and populate user data
    const member = await Member.findOne({ 
      _id: memberId, 
      orgId, 
      isActive: true 
    }).populate('userId', 'name email');

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Member not found'
      });
    }

    // 3. Validate membership status
    if (member.membershipStatus !== 'active') {
      return res.status(403).json({
        status: 'error',
        message: `Cannot check in. Membership status: ${member.membershipStatus}`,
        membershipStatus: member.membershipStatus
      });
    }

    // 4. Check if membership is expired
    if (member.isExpired) {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot check in. Membership has expired.',
        expiryDate: member.subscriptionEnd
      });
    }

    // 5. Check if member can access gym (combined validation)
    if (!member.canAccessGym()) {
      return res.status(403).json({
        status: 'error',
        message: 'Member cannot access gym. Please check membership status.'
      });
    }

    // 6. Get current date and time
    const now = new Date();
    const date = now.toISOString().split('T')[0]; // "YYYY-MM-DD"
    const checkInTime = now.toTimeString().split(' ')[0]; // "HH:MM:SS"

    // 7. Check if already checked in today
    const existingAttendance = await Attendance.findOne({ 
      memberId, 
      date 
    });

    if (existingAttendance) {
      return res.status(409).json({
        status: 'error',
        message: 'Member already checked in today',
        checkInTime: existingAttendance.checkInTime,
        attendance: existingAttendance
      });
    }

    // 8. Create attendance record
    const attendance = await Attendance.create({
      memberId,
      orgId,
      date,
      checkInTime,
      markedBy: adminId
    });

    // 9. Populate attendance data for response
    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('memberId', 'userId membershipStatus subscriptionEnd')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('markedBy', 'name');

    // 10. Send response
    res.status(201).json({
      status: 'success',
      message: 'Member checked in successfully',
      data: {
        attendance: populatedAttendance,
        memberName: member.userId.name,
        checkInTime: checkInTime
      }
    });

  } catch (error) {
    console.error('Check-in error:', error);
    
    // Handle duplicate key error (shouldn't happen due to check, but just in case)
    if (error.code === 11000) {
      return res.status(409).json({
        status: 'error',
        message: 'Member already checked in today'
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Failed to check in member',
      error: error.message
    });
  }
};


// ============================================
// CHECK OUT MEMBER (Admin marks check-out)
// ============================================

/**
 * Check out a member
 * @route PATCH /api/attendance/:id/check-out
 * @access Private (Admin/Trainer only)
 */
const checkOutMember = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;

    // 1. Find attendance record
    const attendance = await Attendance.findOne({ 
      _id: id, 
      orgId 
    });

    if (!attendance) {
      return res.status(404).json({
        status: 'error',
        message: 'Attendance record not found'
      });
    }

    // 2. Check if already checked out
    if (attendance.checkOutTime) {
      return res.status(400).json({
        status: 'error',
        message: 'Member already checked out',
        checkOutTime: attendance.checkOutTime
      });
    }

    // 3. Get current time
    const now = new Date();
    const checkOutTime = now.toTimeString().split(' ')[0]; // "HH:MM:SS"

    // 4. Mark check-out
    await attendance.markCheckOut(checkOutTime);

    // 5. Populate and return updated attendance
    const updatedAttendance = await Attendance.findById(id)
      .populate('memberId', 'userId')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('markedBy', 'name');

    res.status(200).json({
      status: 'success',
      message: 'Member checked out successfully',
      data: {
        attendance: updatedAttendance,
        sessionDuration: updatedAttendance.sessionDuration // Virtual property
      }
    });

  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to check out member',
      error: error.message
    });
  }
};


// ============================================
// GET TODAY'S ATTENDANCE
// ============================================

/**
 * Get all check-ins for today
 * @route GET /api/attendance/today
 * @access Private (Admin/Trainer)
 */
const getTodayAttendance = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    // Get today's attendance using static method
    const attendances = await Attendance.findTodayByOrg(orgId);

    // Separate into currently in gym vs checked out
    const currentlyInGym = attendances.filter(a => a.checkOutTime === null);
    const checkedOut = attendances.filter(a => a.checkOutTime !== null);

    res.status(200).json({
      status: 'success',
      data: {
        today: new Date().toISOString().split('T')[0],
        totalCheckIns: attendances.length,
        currentlyInGym: currentlyInGym.length,
        checkedOut: checkedOut.length,
        attendances: {
          all: attendances,
          currentlyInGym,
          checkedOut
        }
      }
    });

  } catch (error) {
    console.error('Get today attendance error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve today\'s attendance',
      error: error.message
    });
  }
};


// ============================================
// GET CURRENTLY IN GYM
// ============================================

/**
 * Get members currently in the gym (checked in but not checked out)
 * @route GET /api/attendance/current
 * @access Private (Admin/Trainer)
 */
const getCurrentlyInGym = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    const membersInGym = await Attendance.findCurrentlyInGym(orgId);

    res.status(200).json({
      status: 'success',
      data: {
        count: membersInGym.length,
        members: membersInGym
      }
    });

  } catch (error) {
    console.error('Get currently in gym error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve current members',
      error: error.message
    });
  }
};


// ============================================
// GET ALL ATTENDANCE (WITH FILTERS)
// ============================================

/**
 * Get attendance records with optional filters
 * @route GET /api/attendance
 * @access Private (Admin/Trainer)
 */
const getAllAttendance = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const {
      memberId,
      startDate,
      endDate,
      page = 1,
      limit = 50
    } = req.query;

    // Build query
    let query = { orgId };

    // Filter by member
    if (memberId) {
      query.memberId = memberId;
    }

    // Filter by date range
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    } else if (startDate) {
      query.date = { $gte: startDate };
    } else if (endDate) {
      query.date = { $lte: endDate };
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    const attendances = await Attendance.find(query)
      .populate('memberId', 'userId membershipStatus')
      .populate({
        path: 'memberId',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .populate('markedBy', 'name')
      .sort({ date: -1, checkInTime: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalRecords = await Attendance.countDocuments(query);

    res.status(200).json({
      status: 'success',
      data: {
        attendances,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalRecords / parseInt(limit)),
          totalRecords,
          recordsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all attendance error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve attendance records',
      error: error.message
    });
  }
};


// ============================================
// GET MEMBER ATTENDANCE HISTORY
// ============================================

/**
 * Get attendance history for a specific member
 * @route GET /api/attendance/member/:memberId
 * @access Private (Admin/Trainer/Member themselves)
 */
const getMemberAttendance = async (req, res) => {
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
    // Members can only view their own attendance
    if (userRole === 'member' && member.userId.toString() !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only view your own attendance'
      });
    }

    // 3. Get attendance history
    const attendances = await Attendance.findByMember(memberId, parseInt(limit));

    // 4. Calculate statistics
    const totalVisits = attendances.length;
    const thisMonth = attendances.filter(a => {
      const month = a.date.substring(0, 7); // "YYYY-MM"
      const currentMonth = new Date().toISOString().substring(0, 7);
      return month === currentMonth;
    }).length;

    res.status(200).json({
      status: 'success',
      data: {
        member: {
          id: member._id,
          name: member.userId ? member.userId.name : 'Unknown'
        },
        statistics: {
          totalVisits,
          thisMonth
        },
        attendances
      }
    });

  } catch (error) {
    console.error('Get member attendance error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve member attendance',
      error: error.message
    });
  }
};


// ============================================
// GET MY ATTENDANCE (Member views own)
// ============================================

/**
 * Get logged-in member's own attendance history
 * @route GET /api/attendance/my-history
 * @access Private (Member role)
 */
const getMyAttendance = async (req, res) => {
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

    // 2. Get attendance history
    const attendances = await Attendance.findByMember(member._id, parseInt(limit));

    // 3. Calculate statistics
    const totalVisits = attendances.length;
    const thisMonth = attendances.filter(a => {
      const month = a.date.substring(0, 7);
      const currentMonth = new Date().toISOString().substring(0, 7);
      return month === currentMonth;
    }).length;

    res.status(200).json({
      status: 'success',
      data: {
        statistics: {
          totalVisits,
          thisMonth
        },
        attendances
      }
    });

  } catch (error) {
    console.error('Get my attendance error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve your attendance',
      error: error.message
    });
  }
};


// ============================================
// GET ATTENDANCE STATISTICS
// ============================================

/**
 * Get attendance statistics for a date range
 * @route GET /api/attendance/stats
 * @access Private (Admin only)
 */
const getAttendanceStats = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const { startDate, endDate } = req.query;

    // Default to current month if no dates provided
    const today = new Date();
    const defaultStartDate = new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString().split('T')[0];
    const defaultEndDate = today.toISOString().split('T')[0];

    const start = startDate || defaultStartDate;
    const end = endDate || defaultEndDate;

    // Get statistics using static method
    const stats = await Attendance.getStats(orgId, start, end);

    res.status(200).json({
      status: 'success',
      data: stats
    });

  } catch (error) {
    console.error('Get attendance stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve attendance statistics',
      error: error.message
    });
  }
};


// ============================================
// SEARCH MEMBER FOR CHECK-IN
// ============================================

/**
 * Search for a member to check in (by name, email, or ID)
 * @route GET /api/attendance/search-member
 * @access Private (Admin/Trainer)
 */
const searchMemberForCheckIn = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const { query } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        status: 'error',
        message: 'Search query must be at least 2 characters'
      });
    }

    // Search in User collection by name or email
    const users = await User.find({
      orgId,
      role: 'member',
      isActive: true,
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    }).limit(10);

    // Get member profiles for these users
    const userIds = users.map(u => u._id);
    const members = await Member.find({
      userId: { $in: userIds },
      orgId,
      isActive: true
    }).populate('userId', 'name email');

    // Add membership status info
    const results = members.map(member => ({
      memberId: member._id,
      name: member.userId.name,
      email: member.userId.email,
      membershipStatus: member.membershipStatus,
      subscriptionEnd: member.subscriptionEnd,
      isExpired: member.isExpired,
      canCheckIn: member.canAccessGym()
    }));

    res.status(200).json({
      status: 'success',
      data: {
        results,
        count: results.length
      }
    });

  } catch (error) {
    console.error('Search member error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to search members',
      error: error.message
    });
  }
  // ============================================
// KIOSK CHECK-IN / CHECK-OUT (Public)
// ============================================

/**
 * Smart kiosk endpoint — checks in OR checks out based on current state
 * Member types their 4-digit code, system decides what to do
 * @route POST /api/attendance/kiosk
 * @access Public (no login required — reception kiosk)
 */
const kioskCheckInOut = async (req, res) => {
  try {
    const { memberCode, orgId } = req.body

    // 1. Validate inputs
    if (!memberCode || !orgId) {
      return res.status(400).json({
        status: 'error',
        message: 'Member code and organization ID are required'
      })
    }

    // 2. Find member by their 4-digit code within this org
    // memberCode is unique per org so this will return exactly one member
    const member = await Member.findOne({
      memberCode: parseInt(memberCode),
      orgId,
      isActive: true
    }).populate('userId', 'name email')

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Invalid member code. Please try again.'
      })
    }

    // 3. Check membership is active before allowing entry
    if (!member.canAccessGym()) {
      return res.status(403).json({
        status: 'error',
        message: `Access denied. Membership is ${member.membershipStatus}.`,
        memberName: member.userId.name
      })
    }

    // 4. Get today's date
    const now = new Date()
    const date = now.toISOString().split('T')[0]   // "YYYY-MM-DD"
    const time = now.toTimeString().split(' ')[0]  // "HH:MM:SS"

    // 5. Check if an open attendance record exists for today
    // "Open" means checked in but NOT yet checked out (checkOutTime is null)
    const openRecord = await Attendance.findOne({
      memberId: member._id,
      date,
      checkOutTime: null  // null = still inside gym
    })

    // 6. Decision — check in or check out?
    if (!openRecord) {
  // Check if they already completed a session today
  const completedRecord = await Attendance.findOne({
    memberId: member._id,
    date,
    checkOutTime: { $ne: null }  // has a checkout = session completed
  })

  if (completedRecord) {
    return res.status(400).json({
      status: 'error',
      message: `${member.userId.name} has already completed a session today.`
    })
  }

  // No record at all — fresh check in
  const attendance = await Attendance.create({
    memberId: member._id,
    orgId,
    date,
    checkInTime: time,
    markedBy: null
  })

  return res.status(201).json({
    status: 'success',
    action: 'check-in',
    message: `Welcome, ${member.userId.name}!`,
    data: {
      memberName: member.userId.name,
      checkInTime: time,
      attendanceId: attendance._id
    }
  })
}else {
      // Open record found → member is leaving → CHECK OUT
      await openRecord.markCheckOut(time)

  const updatedRecord = await Attendance.findById(openRecord._id)

  return res.status(200).json({
    status: 'success',
    action: 'check-out',
    message: `Goodbye, ${member.userId.name}! See you soon.`,
    data: {
      memberName: member.userId.name,
      checkInTime: openRecord.checkInTime,
      checkOutTime: time,
      sessionDuration: updatedRecord.sessionDuration
        }
      })
    }

  } catch (error) {
    console.error('Kiosk error:', error)
    res.status(500).json({
      status: 'error',
      message: 'Something went wrong. Please try again.',
      error: error.message
    })
  }
}
};
// ============================================
// KIOSK CHECK-IN / CHECK-OUT (Public)
// ============================================

const kioskCheckInOut = async (req, res) => {
  try {
    const { memberCode, orgId } = req.body

    if (!memberCode || !orgId) {
      return res.status(400).json({
        status: 'error',
        message: 'Member code and organization ID are required'
      })
    }

    const member = await Member.findOne({
      memberCode: parseInt(memberCode),
      orgId,
      isActive: true
    }).populate('userId', 'name email')

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Invalid member code. Please try again.'
      })
    }

    if (!member.canAccessGym()) {
      return res.status(403).json({
        status: 'error',
        message: `Access denied. Membership is ${member.membershipStatus}.`,
        memberName: member.userId.name
      })
    }

    const now = new Date()
    const date = now.toISOString().split('T')[0]
    const time = now.toTimeString().split(' ')[0]

    const openRecord = await Attendance.findOne({
      memberId: member._id,
      date,
      checkOutTime: null
    })

    if (!openRecord) {
  // Check if already completed a session today
  const completedRecord = await Attendance.findOne({
    memberId: member._id,
    date,
    checkOutTime: { $ne: null }
  })

  if (completedRecord) {
    return res.status(400).json({
      status: 'error',
      message: `${member.userId.name} has already completed a session today.`
    })
  }

  const attendance = await Attendance.create({
    memberId: member._id,
    orgId,
    date,
    checkInTime: time,
    markedBy: null
  })

  return res.status(201).json({
    status: 'success',
    action: 'check-in',
    message: `Welcome, ${member.userId.name}!`,
    data: {
      memberName: member.userId.name,
      checkInTime: time,
      attendanceId: attendance._id
    }
  })
} else {
      await openRecord.markCheckOut(time)

      return res.status(200).json({
        status: 'success',
        action: 'check-out',
        message: `Goodbye, ${member.userId.name}! See you soon.`,
        data: {
          memberName: member.userId.name,
          checkInTime: openRecord.checkInTime,
          checkOutTime: time,
          sessionDuration: openRecord.sessionDuration
        }
      })
    }

  } catch (error) {
    console.error('Kiosk error:', error)

    // Duplicate key = member already has an attendance record today
    if (error.code === 11000) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already completed a session today.'
      })
    }

    res.status(500).json({
      status: 'error',
      message: 'Something went wrong. Please try again.',
      error: error.message
    })
  }
}


// ============================================
// EXPORT CONTROLLER FUNCTIONS
// ============================================

module.exports = {
  checkInMember,
  checkOutMember,
  getTodayAttendance,
  getCurrentlyInGym,
  getAllAttendance,
  getMemberAttendance,
  getMyAttendance,
  getAttendanceStats,
  searchMemberForCheckIn,
  kioskCheckInOut
};