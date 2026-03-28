// ============================================
// MESSAGE CONTROLLER - CHAT
// ============================================

const Message = require('../models/Message');
const Member = require('../models/Member');

// Helper: create conversationId from two user IDs (sorted for consistency)
const makeConversationId = (id1, id2) => {
  return [id1, id2].sort().join('_');
};

// SEND MESSAGE
const sendMessage = async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user.userId;
    const orgId = req.user.orgId;
    const role = req.user.role;

    if (!receiverId || !content) {
      return res.status(400).json({ status: 'error', message: 'Receiver ID and content are required' });
    }

    // Members can only message their assigned trainer
    if (role === 'member') {
      const member = await Member.findOne({ userId: senderId, orgId, isActive: true });
      if (!member || !member.assignedTrainerId) {
        return res.status(400).json({ status: 'error', message: 'No trainer assigned to you' });
      }
      if (member.assignedTrainerId.toString() !== receiverId) {
        return res.status(403).json({ status: 'error', message: 'You can only message your assigned trainer' });
      }
    }

    // Trainers can only message their assigned members
    if (role === 'trainer') {
      const member = await Member.findOne({
        assignedTrainerId: senderId,
        orgId,
        isActive: true,
        userId: receiverId
      });
      if (!member) {
        return res.status(403).json({ status: 'error', message: 'You can only message your assigned members' });
      }
    }

    const conversationId = makeConversationId(senderId, receiverId);

    const message = await Message.create({
      orgId, conversationId, senderId, receiverId, content
    });

    const populated = await Message.findById(message._id)
      .populate('senderId', 'name')
      .populate('receiverId', 'name');

    res.status(201).json({ status: 'success', data: { message: populated } });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to send message', error: error.message });
  }
};

// GET CONVERSATION (between two users)
const getConversation = async (req, res) => {
  try {
    const { otherId } = req.params;
    const userId = req.user.userId;
    const orgId = req.user.orgId;

    const conversationId = makeConversationId(userId, otherId);

    const messages = await Message.find({ conversationId, orgId })
      .populate('senderId', 'name')
      .populate('receiverId', 'name')
      .sort({ createdAt: 1 });

    // Mark received messages as read
    await Message.updateMany(
      { conversationId, receiverId: userId, isRead: false },
      { isRead: true }
    );

    res.status(200).json({ status: 'success', data: { messages } });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to load conversation', error: error.message });
  }
};

// GET MY CONVERSATIONS (Trainer sees list of member chats with unread counts)
const getMyConversations = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orgId = req.user.orgId;
    const role = req.user.role;

    // Find all messages where user is sender or receiver
    const allMessages = await Message.find({
      orgId,
      $or: [{ senderId: userId }, { receiverId: userId }]
    })
      .populate('senderId', 'name')
      .populate('receiverId', 'name')
      .sort({ createdAt: -1 });

    // Group by conversationId
    const conversationMap = {};
    for (const msg of allMessages) {
      if (!conversationMap[msg.conversationId]) {
        const otherUser = msg.senderId._id.toString() === userId
          ? msg.receiverId
          : msg.senderId;

        conversationMap[msg.conversationId] = {
          conversationId: msg.conversationId,
          otherUser: { _id: otherUser._id, name: otherUser.name },
          lastMessage: msg.content,
          lastMessageAt: msg.createdAt,
          unreadCount: 0
        };
      }
      // Count unread messages sent TO this user
      if (msg.receiverId._id.toString() === userId && !msg.isRead) {
        conversationMap[msg.conversationId].unreadCount++;
      }
    }

    const conversations = Object.values(conversationMap)
      .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

    res.status(200).json({ status: 'success', data: { conversations } });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to load conversations', error: error.message });
  }
};

module.exports = { sendMessage, getConversation, getMyConversations };
