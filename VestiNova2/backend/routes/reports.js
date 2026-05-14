import express from 'express';
import mongoose from 'mongoose';
import Report from '../models/Report.js';
import Listing from '../models/Listing.js';
import User from '../models/User.js';
import Message from '../models/Message.js';
import { protect, emailVerified } from '../middleware/auth.js';

const router = express.Router();

const reportPayload = (report) => ({
  id: report._id,
  reporter: report.reporter,
  targetType: report.targetType,
  targetId: report.targetId,
  targetSnapshot: report.targetSnapshot || null,
  reason: report.reason,
  details: report.details,
  status: report.status,
  adminNote: report.adminNote || '',
  reviewedBy: report.reviewedBy || null,
  reviewedAt: report.reviewedAt || null,
  createdAt: report.createdAt,
  updatedAt: report.updatedAt,
});

const validateTarget = async (targetType, targetId) => {
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    return false;
  }

  if (targetType === 'listing') {
    const listing = await Listing.findById(targetId);
    return !!(listing && listing.status !== 'deleted');
  }

  if (targetType === 'user') {
    const user = await User.findById(targetId);
    return !!user;
  }

  if (targetType === 'message') {
    const message = await Message.findById(targetId);
    return !!message;
  }

  return false;
};

const getTargetSnapshot = async (targetType, targetId) => {
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    return null;
  }

  if (targetType === 'listing') {
    const listing = await Listing.findById(targetId).select('title category seller status');
    if (!listing || listing.status === 'deleted') return null;
    return {
      id: listing._id,
      title: listing.title,
      subtitle: listing.category || '',
      ownerId: listing.seller,
    };
  }

  if (targetType === 'user') {
    const user = await User.findById(targetId).select('name email');
    if (!user) return null;
    return {
      id: user._id,
      title: user.name,
      subtitle: user.email || '',
      ownerId: user._id,
    };
  }

  if (targetType === 'message') {
    const message = await Message.findById(targetId).select('text sender recipient');
    if (!message) return null;
    return {
      id: message._id,
      title: (message.text || 'Message').slice(0, 80),
      subtitle: 'Conversation message',
      ownerId: message.sender,
    };
  }

  return null;
};

// @route   POST /api/reports
// @desc    Create a report for listing/user/message
// @access  Private
router.post('/', protect, emailVerified, async (req, res) => {
  try {
    const { targetType, targetId, reason, details = '' } = req.body;
    const allowedTargetTypes = ['listing', 'user', 'message'];
    const allowedReasons = ['fraud', 'counterfeit', 'abuse', 'spam', 'other'];

    if (!allowedTargetTypes.includes(targetType)) {
      return res.status(400).json({
        success: false,
        message: `targetType must be one of: ${allowedTargetTypes.join(', ')}`,
      });
    }

    if (!allowedReasons.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: `reason must be one of: ${allowedReasons.join(', ')}`,
      });
    }

    const snapshot = await getTargetSnapshot(targetType, targetId);
    if (!snapshot) {
      return res.status(404).json({
        success: false,
        message: 'Target not found',
      });
    }

    if (snapshot.ownerId && String(snapshot.ownerId) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot report your own content',
      });
    }

    const existingOpen = await Report.findOne({
      reporter: req.user._id,
      targetType,
      targetId,
      status: { $in: ['open', 'in-review'] },
    });

    if (existingOpen) {
      return res.status(409).json({
        success: false,
        message: 'You already have an open report for this target',
      });
    }

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      targetSnapshot: {
        id: snapshot.id,
        title: snapshot.title,
        subtitle: snapshot.subtitle,
      },
      reason,
      details,
      status: 'open',
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully',
      report: reportPayload(report),
    });
  } catch (error) {
    console.error('Create report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/reports/my
// @desc    Get current user's reports
// @access  Private
router.get('/my', protect, emailVerified, async (req, res) => {
  try {
    const reports = await Report.find({ reporter: req.user._id }).sort({ createdAt: -1 }).limit(100);

    res.json({
      success: true,
      reports: reports.map(reportPayload),
    });
  } catch (error) {
    console.error('Get my reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading your reports',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;
