// ============================================
// ANNOUNCEMENT CONTROLLER
// ============================================

const Announcement = require('../models/Announcement');

// CREATE (Admin only)
const createAnnouncement = async (req, res) => {
  try {
    const { title, content, priority, expiresAt } = req.body;
    const orgId = req.user.orgId;
    const createdBy = req.user.userId;

    if (!title || !content) {
      return res.status(400).json({ status: 'error', message: 'Title and content are required' });
    }

    const announcement = await Announcement.create({
      orgId, title, content, createdBy,
      priority: priority || 'normal',
      expiresAt: expiresAt || null
    });

    const populated = await Announcement.findById(announcement._id)
      .populate('createdBy', 'name');

    res.status(201).json({ status: 'success', message: 'Announcement created', data: { announcement: populated } });
  } catch (error) {
    console.error('Create announcement error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create announcement', error: error.message });
  }
};

// GET ALL (all roles — filtered by org, active, not expired)
const getAllAnnouncements = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    const announcements = await Announcement.find({
      orgId,
      isActive: true,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gte: new Date() } }
      ]
    })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ status: 'success', data: { announcements } });
  } catch (error) {
    console.error('Get announcements error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve announcements', error: error.message });
  }
};

// GET ALL FOR ADMIN (includes inactive)
const getAdminAnnouncements = async (req, res) => {
  try {
    const orgId = req.user.orgId;

    const announcements = await Announcement.find({ orgId })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ status: 'success', data: { announcements } });
  } catch (error) {
    console.error('Get admin announcements error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve announcements', error: error.message });
  }
};

// DELETE (Admin only — soft delete)
const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const orgId = req.user.orgId;

    const announcement = await Announcement.findOne({ _id: id, orgId });
    if (!announcement) return res.status(404).json({ status: 'error', message: 'Announcement not found' });

    announcement.isActive = false;
    await announcement.save();

    res.status(200).json({ status: 'success', message: 'Announcement deleted' });
  } catch (error) {
    console.error('Delete announcement error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete announcement', error: error.message });
  }
};

module.exports = { createAnnouncement, getAllAnnouncements, getAdminAnnouncements, deleteAnnouncement };
