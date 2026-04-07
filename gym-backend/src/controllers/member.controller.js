  // ============================================
  // MEMBER CONTROLLER - MEMBER MANAGEMENT
  // ============================================

  // Import required modules
  const bcrypt = require('bcryptjs');
  const User = require('../models/User');
  const Member = require('../models/Member');
  const Organization = require('../models/Organization');
  const Trainer = require('../models/Trainer');
  const Attendance = require('../models/Attendance');
  const { sendTrainerAssignmentEmail, sendMemberAssignmentEmail } = require('../utils/emailService');
  const { sendTrainerAssignedPush, sendMemberAssignedPush } = require('../utils/pushService');


  // ============================================
  // CREATE MEMBER
  // ============================================

  /**
   * Create a new member (creates User + Member profile)
   * @route POST /api/members
   * @access Private (Admin only)
   */
  const createMember = async (req, res) => {
    try {
      const {
        // User data
        name,
        email,
        password,
        
        // Member data
        membershipType,
        subscriptionStart,
        subscriptionEnd,
        assignedTrainerId,
        height,
        initialWeight,
        bloodGroup,
        medicalConditions,
        emergencyContact
      } = req.body;

      // Get orgId from authenticated user
      const orgId = req.user.orgId;

      // 1. Validate required fields
      if (!name || !email || !password || !membershipType || !subscriptionEnd) {
        return res.status(400).json({
          status: 'error',
          message: 'Required fields: name, email, password, membershipType, subscriptionEnd'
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

      // 4. Validate trainer assignment (if provided)
      if (assignedTrainerId) {
        const trainer = await User.findOne({
          _id: assignedTrainerId,
          orgId,
          role: 'trainer',
          isActive: true
        });

        if (!trainer) {
          return res.status(404).json({
            status: 'error',
            message: 'Trainer not found or invalid'
          });
        }
      }

      const lastMember = await Member.findOne({ orgId, memberCode: { $ne: null } })
        .sort({ memberCode: -1 })  // sort descending so the highest code comes first
      const memberCode = lastMember?.memberCode ? lastMember.memberCode + 1 : 1000

      // 5. Hash password
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // 6. Create User
      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'member',
        orgId,
        isActive: true
      });

      // 7. Create Member profile
      // 7. Create Member profile
    const member = await Member.create({
      userId: user._id,
      orgId,
      membershipType,
      subscriptionStart: subscriptionStart || Date.now(),
      subscriptionEnd,
      assignedTrainerId: assignedTrainerId || null,
      memberCode,              // ← add this line
      height: height || null,
      initialWeight: initialWeight || null,
      bloodGroup: bloodGroup || '',
      medicalConditions: medicalConditions || [],
      emergencyContact: emergencyContact || {},
      isActive: true
    });

      // 8. Update organization member count
      await organization.updateMemberCount(1);

      // 8b. Increment trainer's member count if a trainer was assigned
      if (assignedTrainerId) {
        const trainerProfile = await Trainer.findOne({ userId: assignedTrainerId, orgId });
        if (trainerProfile) {
          await trainerProfile.addMember();
        }
      }

      // 9. Populate member data for response
      const populatedMember = await Member.findById(member._id)
        .populate('userId', 'name email')
        .populate('assignedTrainerId', 'name email');

      // 10. Fire-and-forget Notifications if a trainer is assigned
      if (populatedMember.assignedTrainerId) {
        const gymName = organization.name || 'GymManager';
        const trainer = populatedMember.assignedTrainerId;
        const memberUser = populatedMember.userId;

        // Notify Trainer
        sendTrainerAssignmentEmail(trainer.email, { trainerName: trainer.name, memberName: memberUser.name, gymName });
        sendTrainerAssignedPush(trainer._id, { memberName: memberUser.name });

        // Notify Member
        sendMemberAssignmentEmail(memberUser.email, { trainerName: trainer.name, memberName: memberUser.name, gymName });
        sendMemberAssignedPush(memberUser._id, { trainerName: trainer.name });
      }

      // 11. Send response
      res.status(201).json({
        status: 'success',
        message: 'Member created successfully',
        data: {
          member: populatedMember
        }
      });

    } catch (error) {
      console.error('Create member error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to create member',
        error: error.message
      });
    }
  };


  // ============================================
  // GET ALL MEMBERS
  // ============================================

  /**
   * Get all members in the organization
   * @route GET /api/members
   * @access Private (Admin/Trainer)
   */
  const getAllMembers = async (req, res) => {
    try {
      const orgId = req.user.orgId;
      const userRole = req.user.role;

      // Query parameters for filtering
      const {
        status,        // Filter by membership status
        trainerId,     // Filter by assigned trainer
        page = 1,      // Pagination
        limit = 10     // Items per page
      } = req.query;

      // Build query
      let query = { orgId, isActive: true };

      // Filter by status if provided
      if (status) {
        query.membershipStatus = status;
      }

      // If trainer role, only show their assigned members
      if (userRole === 'trainer') {
        query.assignedTrainerId = req.user.userId;
      }
      // If admin and trainerId provided, filter by that trainer
      else if (trainerId) {
        query.assignedTrainerId = trainerId;
      }

      // Calculate pagination
      const skip = (parseInt(page) - 1) * parseInt(limit);

      // Auto-expire members whose subscription has ended
// This runs silently before returning results
await Member.updateMany(
  {
    orgId,
    isActive: true,
    membershipStatus: 'active',
    subscriptionEnd: { $lt: new Date() }
  },
  { membershipStatus: 'expired' }
)

      // Execute query with pagination
      const members = await Member.find(query)
        .populate('userId', 'name email')
        .populate('assignedTrainerId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));

      // Get total count for pagination metadata
      const totalMembers = await Member.countDocuments(query);

      res.status(200).json({
        status: 'success',
        data: {
          members,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(totalMembers / parseInt(limit)),
            totalMembers,
            membersPerPage: parseInt(limit)
          }
        }
      });

    } catch (error) {
      console.error('Get all members error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to retrieve members',
        error: error.message
      });
    }
  };


  // ============================================
  // GET SINGLE MEMBER
  // ============================================

  /**
   * Get a single member by ID
   * @route GET /api/members/:id
   * @access Private (Admin/Trainer/Self)
   */
  const getMemberById = async (req, res) => {
    try {
      const { id } = req.params;
      const orgId = req.user.orgId;
      const userRole = req.user.role;
      const userId = req.user.userId;

      // Find member
      const member = await Member.findOne({ _id: id, orgId, isActive: true })
        .populate('userId', 'name email createdAt')
        .populate('assignedTrainerId', 'name email');

      if (!member) {
        return res.status(404).json({
          status: 'error',
          message: 'Member not found'
        });
      }

      // Authorization check
      // Trainers can only view their assigned members
      if (userRole === 'trainer' && member.assignedTrainerId?._id.toString() !== userId) {
        return res.status(403).json({
          status: 'error',
          message: 'You can only view your assigned members'
        });
      }

      // Members can only view their own profile
      if (userRole === 'member' && member.userId._id.toString() !== userId) {
        return res.status(403).json({
          status: 'error',
          message: 'You can only view your own profile'
        });
      }

      res.status(200).json({
        status: 'success',
        data: {
          member
        }
      });

    } catch (error) {
      console.error('Get member by ID error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to retrieve member',
        error: error.message
      });
    }
  };


  // ============================================
  // UPDATE MEMBER
  // ============================================

  /**
   * Update member information
   * @route PATCH /api/members/:id
   * @access Private (Admin only)
   */
  const updateMember = async (req, res) => {
    try {
      const { id } = req.params;
      const orgId = req.user.orgId;

      const {
        membershipStatus,
        membershipType,
        subscriptionEnd,
        assignedTrainerId,
        height,
        initialWeight,
        bloodGroup,
        medicalConditions,
        emergencyContact
      } = req.body;

      // 1. Find member
      const member = await Member.findOne({ _id: id, orgId, isActive: true });

      if (!member) {
        return res.status(404).json({
          status: 'error',
          message: 'Member not found'
        });
      }

      // 2. Variable to track if we need to send assignment notifications
      let triggerAssignmentNotification = false;

      // 3. Validate trainer if being reassigned
      // 2. Validate trainer if being reassigned
  if (assignedTrainerId !== undefined) {
    
    // Get old trainer to decrement their count
    const oldTrainerId = member.assignedTrainerId

    if (assignedTrainerId) {
      // Assigning a new trainer — validate they exist
      const newTrainer = await Trainer.findOne({
        userId: assignedTrainerId,
        orgId,
        isActive: true
      })

      if (!newTrainer) {
        return res.status(404).json({
          status: 'error',
          message: 'Trainer not found or invalid'
        })
      }

      // Check capacity before assigning
      if (!newTrainer.canAcceptMembers()) {
        return res.status(400).json({
          status: 'error',
          message: 'Trainer has reached maximum member capacity'
        })
      }

      // Mark that we need to send notifications since this is a positive assignment
      if (!oldTrainerId || oldTrainerId.toString() !== assignedTrainerId.toString()) {
        triggerAssignmentNotification = true;
      }

      // Decrement old trainer's count if switching trainers
      if (oldTrainerId && oldTrainerId.toString() !== assignedTrainerId.toString()) {
        const oldTrainer = await Trainer.findOne({ userId: oldTrainerId, orgId })

        if (oldTrainer && oldTrainer.currentMembers > 0) {
    await oldTrainer.removeMember()
  }
      }

      // Increment new trainer's count
      await newTrainer.addMember()

    } else {
      // Unassigning — decrement old trainer's count
      if (oldTrainerId) {
        const oldTrainer = await Trainer.findOne({ userId: oldTrainerId, orgId })
        if (oldTrainer && oldTrainer.currentMembers > 0) {
    await oldTrainer.removeMember()
  }
      }
    }

    member.assignedTrainerId = assignedTrainerId
  }

      // 3. Update fields
      if (membershipStatus !== undefined) member.membershipStatus = membershipStatus;
      if (membershipType !== undefined) member.membershipType = membershipType;
      if (subscriptionEnd !== undefined) member.subscriptionEnd = subscriptionEnd;
      if (height !== undefined) member.height = height;
      if (initialWeight !== undefined) member.initialWeight = initialWeight;
      if (bloodGroup !== undefined) member.bloodGroup = bloodGroup;
      if (medicalConditions !== undefined) member.medicalConditions = medicalConditions;
      if (emergencyContact !== undefined) {
        member.emergencyContact = {
          ...member.emergencyContact,
          ...emergencyContact
        };
      }

      // 4. Save changes
      await member.save();

      // 5. Populate and return updated member
      const updatedMember = await Member.findById(member._id)
        .populate('userId', 'name email')
        .populate('assignedTrainerId', 'name email');

      // 6. Fire-and-forget notifications if trainer was assigned
      if (triggerAssignmentNotification && updatedMember.assignedTrainerId) {
        const organization = await Organization.findById(orgId);
        const gymName = organization?.name || 'GymManager';
        const trainer = updatedMember.assignedTrainerId;
        const memberUser = updatedMember.userId;

        sendTrainerAssignmentEmail(trainer.email, { trainerName: trainer.name, memberName: memberUser.name, gymName });
        sendTrainerAssignedPush(trainer._id, { memberName: memberUser.name });

        sendMemberAssignmentEmail(memberUser.email, { trainerName: trainer.name, memberName: memberUser.name, gymName });
        sendMemberAssignedPush(memberUser._id, { trainerName: trainer.name });
      }

      res.status(200).json({
        status: 'success',
        message: 'Member updated successfully',
        data: {
          member: updatedMember
        }
      });

    } catch (error) {
      console.error('Update member error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to update member',
        error: error.message
      });
    }
  };


  // ============================================
  // DELETE MEMBER (Soft Delete)
  // ============================================

  /**
   * Delete member (soft delete)
   * @route DELETE /api/members/:id
   * @access Private (Admin only)
   */
  const deleteMember = async (req, res) => {
    try {
      const { id } = req.params;
      const orgId = req.user.orgId;

      // 1. Find member
      const member = await Member.findOne({ _id: id, orgId, isActive: true });

      if (!member) {
        return res.status(404).json({
          status: 'error',
          message: 'Member not found'
        });
      }

      // 2. Soft delete member
      member.isActive = false;
      await member.save();

      // 3. Soft delete associated user
      const user = await User.findById(member.userId);
      if (user) {
        user.isActive = false;
        await user.save();
      }

      // 4. Update organization member count
      const organization = await Organization.findById(orgId);
      if (organization) {
        await organization.updateMemberCount(-1);
      }

      // 5. Decrement trainer member count if the member had a trainer assigned
      if (member.assignedTrainerId) {
        const trainer = await Trainer.findOne({ userId: member.assignedTrainerId, orgId });
        if (trainer && trainer.currentMembers > 0) {
          await trainer.removeMember();
        }
      }

      res.status(200).json({
        status: 'success',
        message: 'Member deleted successfully'
      });

    } catch (error) {
      console.error('Delete member error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to delete member',
        error: error.message
      });
    }
  };


  // ============================================
  // GET EXPIRING MEMBERSHIPS
  // ============================================

  /**
   * Get members with expiring memberships
   * @route GET /api/members/expiring
   * @access Private (Admin only)
   */
  const getExpiringMemberships = async (req, res) => {
    try {
      const orgId = req.user.orgId;
      const { days = 7 } = req.query; // Default: expiring in next 7 days

      const expiringMembers = await Member.findExpiringSoon(orgId, parseInt(days));

      res.status(200).json({
        status: 'success',
        data: {
          expiringMembers,
          count: expiringMembers.length,
          daysThreshold: parseInt(days)
        }
      });

    } catch (error) {
      console.error('Get expiring memberships error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to retrieve expiring memberships',
        error: error.message
      });
    }
    
  };


  // ============================================
  // GET MY PROFILE (Member views own)
  // ============================================

  /**
   * Get logged-in member's own profile with attendance stats
   * @route GET /api/members/me
   * @access Private (Member role)
   */
  const getMyProfile = async (req, res) => {
    try {
      const userId = req.user.userId;
      const orgId = req.user.orgId;

      // Find member profile
      const member = await Member.findOne({ userId, orgId, isActive: true })
        .populate('userId', 'name email createdAt')
        .populate('assignedTrainerId', 'name email');

      if (!member) {
        return res.status(404).json({
          status: 'error',
          message: 'Member profile not found'
        });
      }

      // Get attendance stats
      const attendances = await Attendance.find({ memberId: member._id })
        .sort({ date: -1 });

      const totalVisits = attendances.length;
      const currentMonth = new Date().toISOString().substring(0, 7);
      const thisMonth = attendances.filter(a => a.date.substring(0, 7) === currentMonth).length;

      // Days until expiry
      const now = new Date();
      const expiryDate = new Date(member.subscriptionEnd);
      const daysLeft = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));

      res.status(200).json({
        status: 'success',
        data: {
          member,
          stats: {
            totalVisits,
            thisMonth,
            daysLeft: daysLeft > 0 ? daysLeft : 0
          }
        }
      });

    } catch (error) {
      console.error('Get my profile error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to retrieve your profile',
        error: error.message
      });
    }
  };


  // ============================================
  // UPDATE MY PROFILE (Member updates own)
  // ============================================

  const updateMyProfile = async (req, res) => {
    try {
      const userId = req.user.userId;
      const orgId = req.user.orgId;

      const member = await Member.findOne({ userId, orgId, isActive: true });

      if (!member) {
        return res.status(404).json({
          status: 'error',
          message: 'Member profile not found'
        });
      }

      // Only allow updating specific fields (not membership/trainer info)
      const { height, bloodGroup, medicalConditions, emergencyContact } = req.body;

      if (height !== undefined) member.height = height;
      if (bloodGroup !== undefined) member.bloodGroup = bloodGroup;
      if (medicalConditions !== undefined) member.medicalConditions = medicalConditions;
      if (emergencyContact !== undefined) {
        member.emergencyContact = {
          ...member.emergencyContact,
          ...emergencyContact
        };
      }

      await member.save();

      const updated = await Member.findById(member._id)
        .populate('userId', 'name email createdAt')
        .populate('assignedTrainerId', 'name email');

      res.status(200).json({
        status: 'success',
        message: 'Profile updated successfully',
        data: { member: updated }
      });

    } catch (error) {
      console.error('Update my profile error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to update profile',
        error: error.message
      });
    }
  };


  // ============================================
  // EXPORT CONTROLLER FUNCTIONS
  // ============================================

  module.exports = {
    createMember,
    getAllMembers,
    getMemberById,
    updateMember,
    deleteMember,
    getExpiringMemberships,
    getMyProfile,
    updateMyProfile
  };