// ============================================
// DIET PLAN CONTROLLER
// ============================================

const DietPlan = require('../models/DietPlan');
const Member = require('../models/Member');
const Organization = require('../models/Organization');
const { sendDietPlanEmail } = require('../utils/emailService');
const { sendDietPlanPush } = require('../utils/pushService');

// CREATE
const createDietPlan = async (req, res) => {
  try {
    const { memberId, planName, dietType, days, generalNotes } = req.body;
    const orgId = req.user.orgId;
    const trainerId = req.user.userId;

    if (!memberId || !planName || !dietType || !days || days.length === 0) {
      return res.status(400).json({ status: 'error', message: 'Required: memberId, planName, dietType, days' });
    }

    if (!['veg', 'nonveg'].includes(dietType)) {
      return res.status(400).json({ status: 'error', message: 'dietType must be veg or nonveg' });
    }

    const member = await Member.findOne({ _id: memberId, orgId, isActive: true });
    if (!member) return res.status(404).json({ status: 'error', message: 'Member not found' });

    if (!member.assignedTrainerId || member.assignedTrainerId.toString() !== trainerId) {
      return res.status(403).json({ status: 'error', message: 'You can only create diet plans for your assigned members' });
    }

    const plan = await DietPlan.create({
      memberId, trainerId, orgId, planName, dietType, days,
      generalNotes: generalNotes || '', isActive: true
    });

    // Deactivate previous active plans of the SAME dietType only
    await DietPlan.updateMany(
      { memberId, dietType, _id: { $ne: plan._id }, isActive: true },
      { isActive: false }
    );

    const populated = await DietPlan.findById(plan._id)
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name email' } })
      .populate('trainerId', 'name email');

    // Fire-and-forget: email the assigned member
    (async () => {
      try {
        const memberEmail = populated.memberId?.userId?.email;
        const memberName = populated.memberId?.userId?.name;
        const trainerName = populated.trainerId?.name;
        if (memberEmail) {
          const org = await Organization.findById(orgId).select('gymName');
          await sendDietPlanEmail(memberEmail, {
            memberName: memberName || 'Member',
            planName,
            dietType,
            trainerName: trainerName || 'Your Trainer',
            gymName: org?.gymName || 'Your Gym'
          });
        }
      } catch (emailErr) {
        console.error('Diet plan email notification error:', emailErr.message);
      }
    })();

    // Fire-and-forget: push notification to the member
    const memberUserId = populated.memberId?.userId?._id;
    if (memberUserId) {
      sendDietPlanPush(memberUserId, {
        planName,
        dietType,
        trainerName: populated.trainerId?.name || 'Your Trainer'
      });
    }

    res.status(201).json({ status: 'success', message: 'Diet plan created', data: { plan: populated } });
  } catch (error) {
    console.error('Create diet plan error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create diet plan', error: error.message });
  }
};

// GET ALL
const getAllDietPlans = async (req, res) => {
  try {
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;
    const { memberId, activeOnly = 'true' } = req.query;

    let query = { orgId };
    if (activeOnly === 'true') query.isActive = true;
    if (memberId) query.memberId = memberId;
    if (userRole === 'trainer') query.trainerId = userId;

    const plans = await DietPlan.find(query)
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name email' } })
      .populate('trainerId', 'name email')
      .sort({ updatedAt: -1 });

    res.status(200).json({ status: 'success', data: { plans } });
  } catch (error) {
    console.error('Get diet plans error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve diet plans', error: error.message });
  }
};

// GET MY PLANS (Member — returns both veg and nonveg)
const getMyDietPlan = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orgId = req.user.orgId;

    const member = await Member.findOne({ userId, orgId, isActive: true });
    if (!member) return res.status(404).json({ status: 'error', message: 'Member profile not found' });

    const plans = await DietPlan.findActivePlanByMember(member._id);
    if (!plans || plans.length === 0) {
      return res.status(404).json({ status: 'error', message: 'No active diet plan assigned to you yet' });
    }

    res.status(200).json({ status: 'success', data: { plans } });
  } catch (error) {
    console.error('Get my diet plan error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve diet plan', error: error.message });
  }
};

// UPDATE
const updateDietPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const trainerId = req.user.userId;
    const { planName, days, generalNotes } = req.body;

    const plan = await DietPlan.findOne({ _id: id, orgId });
    if (!plan) return res.status(404).json({ status: 'error', message: 'Diet plan not found' });
    if (plan.trainerId.toString() !== trainerId) {
      return res.status(403).json({ status: 'error', message: 'You can only update plans you created' });
    }

    if (planName !== undefined) plan.planName = planName;
    if (generalNotes !== undefined) plan.generalNotes = generalNotes;
    if (days !== undefined) plan.days = days;

    await plan.save();

    const updated = await DietPlan.findById(plan._id)
      .populate({ path: 'memberId', populate: { path: 'userId', select: 'name email' } })
      .populate('trainerId', 'name email');

    res.status(200).json({ status: 'success', message: 'Diet plan updated', data: { plan: updated } });
  } catch (error) {
    console.error('Update diet plan error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update diet plan', error: error.message });
  }
};

// DELETE
const deleteDietPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;
    const userRole = req.user.role;
    const userId = req.user.userId;

    const plan = await DietPlan.findOne({ _id: id, orgId });
    if (!plan) return res.status(404).json({ status: 'error', message: 'Diet plan not found' });

    const canDelete = userRole === 'admin' || (userRole === 'trainer' && plan.trainerId.toString() === userId);
    if (!canDelete) return res.status(403).json({ status: 'error', message: 'Not authorized to delete this plan' });

    await plan.deactivate();
    res.status(200).json({ status: 'success', message: 'Diet plan deleted' });
  } catch (error) {
    console.error('Delete diet plan error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete diet plan', error: error.message });
  }
};

module.exports = { createDietPlan, getAllDietPlans, getMyDietPlan, updateDietPlan, deleteDietPlan };
