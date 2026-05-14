import express from 'express';
import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Listing from '../models/Listing.js';
import { protect, emailVerified } from '../middleware/auth.js';

const router = express.Router();

const messagePayload = (message) => ({
  id: message._id,
  conversation: message.conversation,
  sender: message.sender
    ? {
        id: message.sender._id || message.sender,
        name: message.sender.name,
        profilePhoto: message.sender.profilePhoto,
      }
    : null,
  recipient: message.recipient
    ? {
        id: message.recipient._id || message.recipient,
        name: message.recipient.name,
        profilePhoto: message.recipient.profilePhoto,
      }
    : null,
  text: message.text,
  attachments: message.attachments,
  readAt: message.readAt,
  createdAt: message.createdAt,
});

const conversationPayload = (conversation, currentUserId, unreadCount = 0) => {
  const participants = Array.isArray(conversation.participants) ? conversation.participants : [];
  const otherParticipant =
    participants.find((participant) => participant && participant._id?.toString() !== currentUserId.toString()) ||
    participants.find((participant) => participant && participant._id) ||
    null;

  return {
    id: conversation._id,
    listing: conversation.listing
      ? {
          id: conversation.listing._id,
          title: conversation.listing.title,
          price: conversation.listing.price,
          coverImage: conversation.listing.images?.[0]?.url || '',
        }
      : null,
    otherParticipant: otherParticipant
      ? {
          id: otherParticipant._id,
          name: otherParticipant.name,
          profilePhoto: otherParticipant.profilePhoto,
          location: otherParticipant.location,
        }
      : null,
    lastMessageText: conversation.lastMessageText || '',
    lastMessageAt: conversation.lastMessageAt,
    unreadCount,
    updatedAt: conversation.updatedAt,
    createdAt: conversation.createdAt,
  };
};

// @route   GET /api/conversations
// @desc    Get authenticated user's conversations
// @access  Private
router.get('/', protect, emailVerified, async (req, res) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate('participants', 'name profilePhoto location')
      .populate('listing', 'title price images')
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    const unreadCounts = await Promise.all(
      conversations.map((conversation) =>
        Message.countDocuments({
          conversation: conversation._id,
          recipient: req.user._id,
          readAt: null,
        })
      )
    );

    res.json({
      success: true,
      conversations: conversations.map((conversation, index) =>
        conversationPayload(conversation, req.user._id, unreadCounts[index])
      ),
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading conversations',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/conversations/start
// @desc    Start conversation for a listing or direct recipient
// @access  Private
router.post('/start', protect, emailVerified, async (req, res) => {
  try {
    const { listingId, recipientId, initialMessage = '' } = req.body;

    let finalRecipientId = recipientId;
    let listing = null;

    if (listingId) {
      if (!mongoose.Types.ObjectId.isValid(listingId)) {
        return res.status(400).json({ success: false, message: 'Invalid listing ID' });
      }

      listing = await Listing.findById(listingId).select('seller status moderationStatus');
      if (!listing || listing.status === 'deleted') {
        return res.status(404).json({ success: false, message: 'Listing not found' });
      }

      finalRecipientId = String(listing.seller);
    }

    if (!finalRecipientId || !mongoose.Types.ObjectId.isValid(finalRecipientId)) {
      return res.status(400).json({ success: false, message: 'Valid recipient is required' });
    }

    if (finalRecipientId.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot start a conversation with yourself',
      });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, finalRecipientId], $size: 2 },
      listing: listingId || null,
    })
      .populate('participants', 'name profilePhoto location')
      .populate('listing', 'title price images');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, finalRecipientId],
        listing: listingId || null,
        lastMessageText: '',
        lastMessageAt: null,
      });

      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'name profilePhoto location')
        .populate('listing', 'title price images');
    }

    const text = String(initialMessage || '').trim();
    if (text) {
      await Message.create({
        conversation: conversation._id,
        sender: req.user._id,
        recipient: finalRecipientId,
        text,
      });

      conversation.lastMessageText = text;
      conversation.lastMessageAt = new Date();
      await conversation.save();
    }

    res.status(201).json({
      success: true,
      message: 'Conversation ready',
      conversation: conversationPayload(conversation, req.user._id, 0),
    });
  } catch (error) {
    console.error('Start conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while starting conversation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/conversations/:id/messages
// @desc    Get messages for a conversation
// @access  Private
router.get('/:id/messages', protect, emailVerified, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const isParticipant = conversation.participants.some(
      (participantId) => participantId.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Access denied for this conversation' });
    }

    const messages = await Message.find({ conversation: conversation._id })
      .populate('sender', 'name profilePhoto')
      .populate('recipient', 'name profilePhoto')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      messages: messages.map(messagePayload),
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading messages',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/conversations/:id/messages
// @desc    Send message in conversation
// @access  Private
router.post('/:id/messages', protect, emailVerified, async (req, res) => {
  try {
    const { text = '' } = req.body;
    const cleanText = String(text).trim();

    if (!cleanText) {
      return res.status(400).json({ success: false, message: 'Message text is required' });
    }

    const conversation = await Conversation.findById(req.params.id).populate('participants', '_id');

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const participantIds = conversation.participants.map((participant) => participant._id.toString());
    if (!participantIds.includes(req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Access denied for this conversation' });
    }

    const recipientId = participantIds.find((id) => id !== req.user._id.toString());

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      recipient: recipientId,
      text: cleanText,
    });

    conversation.lastMessageText = cleanText;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name profilePhoto')
      .populate('recipient', 'name profilePhoto');

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: messagePayload(populatedMessage),
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while sending message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/conversations/:id/read
// @desc    Mark conversation messages as read for current user
// @access  Private
router.patch('/:id/read', protect, emailVerified, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const isParticipant = conversation.participants.some(
      (participantId) => participantId.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Access denied for this conversation' });
    }

    await Message.updateMany(
      {
        conversation: conversation._id,
        recipient: req.user._id,
        readAt: null,
      },
      { $set: { readAt: new Date() } }
    );

    res.json({ success: true, message: 'Conversation marked as read' });
  } catch (error) {
    console.error('Mark conversation read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating read status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;
