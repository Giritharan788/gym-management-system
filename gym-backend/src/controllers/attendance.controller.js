// ============================================
// ATTENDANCE CONTROLLER - CHECK-IN MANAGEMENT
// ============================================

const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const User = require('../models/User');


// ============================================
// CHECK IN MEMBER
// ============================================

const checkInMember = async (req, res) => {
  try {
    const { memberId } = req.body;
    const orgId = req.user.orgId;
    const adminId = req.user.userId;

    if (!memberId) {
      return res.status(400).json({ status: 'error', message: 'Member ID is required' });
    }

    const member = await Member.findOne({ _id: memberId, orgId, isActive: true })
      .populate('userId', 'name email');

    if (!member) {
      return res.status(404).json({ status: 'error', message: 'Member not found' });
    }

    if (member.membershipStatus !== 'active') {
      return res.status(403).json({
        status: 'error',
        message: `Cannot check in. Membership status: ${member.membershipStatus}`,
        membershipStatus: member.membershipStatus
      });
    }

    if (member.isExpired) {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot check in. Membership has expired.',
        expiryDate: member.subscriptionEnd
      });
    }

    if (!member.canAccessGym()) {
      return res.status(403).json({
        status: 'error',
        message: 'Member cannot access gym. Please check membership status.'
      });
    }

    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const checkInTime = now.toTimeString().split(' ')[0];

    const existingAttendance = await Attendance.findOne({ memberId, date });

    if (existingAttendance) {
      return res.status(409).json({
        status: 'error',
        message: 'Member already checked in today',
        checkInTime: existingAttendance.checkInTime,
        attendance: existingAttendance
      });
    }

    const attendance = await Attendance.create({
      memberId,
      orgId,
      date,
      checkInTime,
      markedBy: adminId
    });

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('memberId', 'userId membershipStatus subscriptionEnd')
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name email' } })
      .populate('markedBy', 'name');

    res.status(201).json({
      status: 'success',
      message: 'Member checked in successfully',
      data: {
        attendance: populatedAttendance,
        memberName: member.userId.name,
        checkInTime
      }
    });

  } catch (error) {
    console.error('Check-in error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ status: 'error', message: 'Member already checked in today' });
    }
    res.status(500).json({ status: 'error', message: 'Failed to check in member', error: error.message });
  }
};


// ============================================
// CHECK OUT MEMBER
// ============================================

const checkOutMember = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;

    const attendance = await Attendance.findOne({ _id: id, orgId });

    if (!attendance) {
      return res.status(404).json({ status: 'error', message: 'Attendance record not found' });
    }

    if (attendance.checkOutTime) {
      return res.status(400).json({
        status: 'error',
        message: 'Member already checked out',
        checkOutTime: attendance.checkOutTime
      });
    }

    const now = new Date();
    const checkOutTime = now.toTimeString().split(' ')[0];

    await attendance.markCheckOut(checkOutTime);

    const updatedAttendance = await Attendance.findById(id)
      .populate('memberId', 'userId')
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name email' } })
      .populate('markedBy', 'name');

    res.status(200).json({
      status: 'success',
      message: 'Member checked out successfully',
      data: {
        attendance: updatedAttendance,
        sessionDuration: updatedAttendance.sessionDuration
      }
    });

  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to check out member', error: error.message });
  }
};


// ============================================
// GET TODAY'S ATTENDANCE
// ============================================

const getTodayAttendance = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    let attendances = await Attendance.findTodayByOrg(orgId);

    // If trainer, filter to only show their assigned members' attendance
    if (userRole === 'trainer') {
      const trainerMembers = await Member.find({
        orgId,
        assignedTrainerId: userId,
        isActive: true
      }).select('_id');
      const memberIds = trainerMembers.map(m => m._id.toString());
      attendances = attendances.filter(a =>
        memberIds.includes(a.memberId?._id?.toString())
      );
    }

    const currentlyInGym = attendances.filter(a => a.checkOutTime === null);
    const checkedOut = attendances.filter(a => a.checkOutTime !== null);

    res.status(200).json({
      status: 'success',
      data: {
        today: new Date().toISOString().split('T')[0],
        totalCheckIns: attendances.length,
        currentlyInGym: currentlyInGym.length,
        checkedOut: checkedOut.length,
        attendances: { all: attendances, currentlyInGym, checkedOut }
      }
    });

  } catch (error) {
    console.error('Get today attendance error:', error);
    res.status(500).json({ status: 'error', message: "Failed to retrieve today's attendance", error: error.message });
  }
};


// ============================================
// GET CURRENTLY IN GYM
// ============================================

const getCurrentlyInGym = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const membersInGym = await Attendance.findCurrentlyInGym(orgId);

    res.status(200).json({
      status: 'success',
      data: { count: membersInGym.length, members: membersInGym }
    });

  } catch (error) {
    console.error('Get currently in gym error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve current members', error: error.message });
  }
};


// ============================================
// GET ALL ATTENDANCE (WITH FILTERS)
// ============================================

const getAllAttendance = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;
    const { memberId, startDate, endDate, page = 1, limit = 50 } = req.query;

    let query = { orgId };
    if (memberId) query.memberId = memberId;
    if (startDate && endDate) query.date = { $gte: startDate, $lte: endDate };
    else if (startDate) query.date = { $gte: startDate };
    else if (endDate) query.date = { $lte: endDate };

    // If trainer, restrict to only their assigned members
    if (userRole === 'trainer') {
      const trainerMembers = await Member.find({
        orgId,
        assignedTrainerId: userId,
        isActive: true
      }).select('_id');
      const memberIds = trainerMembers.map(m => m._id);

      // If a specific memberId was requested, verify it belongs to this trainer
      if (memberId) {
        if (!memberIds.some(id => id.toString() === memberId)) {
          return res.status(403).json({
            status: 'error',
            message: 'You can only view attendance for your assigned members'
          });
        }
      } else {
        // No specific member requested → filter to only trainer's members
        query.memberId = { $in: memberIds };
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const attendances = await Attendance.find(query)
      .populate('memberId', 'userId membershipStatus')
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name email' } })
      .populate('markedBy', 'name')
      .sort({ date: -1, checkInTime: -1 })
      .skip(skip)
      .limit(parseInt(limit));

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
    res.status(500).json({ status: 'error', message: 'Failed to retrieve attendance records', error: error.message });
  }
};


// ============================================
// GET MEMBER ATTENDANCE HISTORY
// ============================================

const getMemberAttendance = async (req, res) => {
  try {
    const { memberId } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;
    const { limit = 30 } = req.query;

    const member = await Member.findOne({ _id: memberId, orgId });

    if (!member) {
      return res.status(404).json({ status: 'error', message: 'Member not found' });
    }

    if (userRole === 'member' && member.userId.toString() !== userId) {
      return res.status(403).json({ status: 'error', message: 'You can only view your own attendance' });
    }

    const attendances = await Attendance.findByMember(memberId, parseInt(limit));

    const totalVisits = attendances.length;
    const thisMonth = attendances.filter(a => {
      const month = a.date.substring(0, 7);
      const currentMonth = new Date().toISOString().substring(0, 7);
      return month === currentMonth;
    }).length;

    res.status(200).json({
      status: 'success',
      data: {
        member: { id: member._id, name: member.userId ? member.userId.name : 'Unknown' },
        statistics: { totalVisits, thisMonth },
        attendances
      }
    });

  } catch (error) {
    console.error('Get member attendance error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve member attendance', error: error.message });
  }
};


// ============================================
// GET MY ATTENDANCE (Member views own)
// ============================================

const getMyAttendance = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orgId = req.user.orgId;
    const { limit = 30 } = req.query;

    const member = await Member.findOne({ userId, orgId, isActive: true });

    if (!member) {
      return res.status(404).json({ status: 'error', message: 'Member profile not found' });
    }

    const attendances = await Attendance.findByMember(member._id, parseInt(limit));

    const totalVisits = attendances.length;
    const thisMonth = attendances.filter(a => {
      const month = a.date.substring(0, 7);
      const currentMonth = new Date().toISOString().substring(0, 7);
      return month === currentMonth;
    }).length;

    res.status(200).json({
      status: 'success',
      data: { statistics: { totalVisits, thisMonth }, attendances }
    });

  } catch (error) {
    console.error('Get my attendance error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve your attendance', error: error.message });
  }
};


// ============================================
// GET ATTENDANCE STATISTICS
// ============================================

const getAttendanceStats = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const { startDate, endDate } = req.query;

    const today = new Date();
    const defaultStartDate = new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString().split('T')[0];
    const defaultEndDate = today.toISOString().split('T')[0];

    const start = startDate || defaultStartDate;
    const end = endDate || defaultEndDate;

    const stats = await Attendance.getStats(orgId, start, end);

    res.status(200).json({ status: 'success', data: stats });

  } catch (error) {
    console.error('Get attendance stats error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve attendance statistics', error: error.message });
  }
};


// ============================================
// SEARCH MEMBER FOR CHECK-IN
// ============================================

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

    const users = await User.find({
      orgId,
      role: 'member',
      isActive: true,
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    }).limit(10);

    const userIds = users.map(u => u._id);
    const members = await Member.find({
      userId: { $in: userIds },
      orgId,
      isActive: true
    }).populate('userId', 'name email');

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
      data: { results, count: results.length }
    });

  } catch (error) {
    console.error('Search member error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to search members',
      error: error.message
    });
  }
};


// ============================================
// KIOSK CHECK-IN / CHECK-OUT
// ============================================

// HOW THE TOGGLE LOGIC WORKS:
// Step 1 — Look for an "open" record today: { memberId, date, checkOutTime: null }
//           checkOutTime: null means "member is currently inside, not left yet"
// Step 2 — If NO open record found:
//           → Check if there's a COMPLETED record (checkOutTime is set)
//             YES → they already came and went today → block
//             NO  → fresh day, create check-in record
// Step 3 — If open record EXISTS → they're inside → check them OUT
//
// Why one record per day works:
// The unique MongoDB index { memberId: 1, date: 1 } ensures only one document
// per member per day. This makes the check-in/check-out toggle bulletproof —
// we flip the same document from "open" to "closed" (null → time string).

const kioskCheckInOut = async (req, res) => {
  try {
    const { memberCode, orgId } = req.body;

    if (!memberCode || !orgId) {
      return res.status(400).json({
        status: 'error',
        message: 'Member code and organization ID are required'
      });
    }

    const member = await Member.findOne({
      memberCode: parseInt(memberCode),
      orgId,
      isActive: true
    }).populate('userId', 'name email');

    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'Invalid member code. Please try again.'
      });
    }

    if (!member.canAccessGym()) {
      return res.status(403).json({
        status: 'error',
        message: `Access denied. Membership is ${member.membershipStatus}.`,
        memberName: member.userId.name
      });
    }

    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().split(' ')[0];

    // Look for an open record (member is currently inside)
    const openRecord = await Attendance.findOne({
      memberId: member._id,
      date,
      checkOutTime: null
    });

    if (!openRecord) {
      // No open record — check if they already completed a session today
      const completedRecord = await Attendance.findOne({
        memberId: member._id,
        date,
        checkOutTime: { $ne: null }
      });

      if (completedRecord) {
        return res.status(400).json({
          status: 'error',
          message: `${member.userId.name} has already completed a session today.`
        });
      }

      // No record at all → CHECK IN
      const attendance = await Attendance.create({
        memberId: member._id,
        orgId,
        date,
        checkInTime: time,
        markedBy: null
      });

      // NOTE: `action` is a TOP-LEVEL field in the response.
      // The frontend reads result.action (not result.data.action).
      // `memberName`, `checkInTime` etc. are inside `data`.
      return res.status(201).json({
        status: 'success',
        action: 'check-in',
        message: `Welcome, ${member.userId.name}!`,
        data: {
          memberName: member.userId.name,
          checkInTime: time,
          attendanceId: attendance._id
        }
      });

    } else {
      // Open record found → CHECK OUT
      // markCheckOut sets this.checkOutTime = time and saves.
      // After this call, openRecord.checkOutTime is set in memory,
      // so the sessionDuration virtual property computes correctly.
      await openRecord.markCheckOut(time);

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
      });
    }

  } catch (error) {
    console.error('Kiosk error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already completed a session today.'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Something went wrong. Please try again.',
      error: error.message
    });
  }
};


// ============================================
// EXPORT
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