import express from 'express';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import Review from '../models/Review.js';
import Report from '../models/Report.js';
import { protect, admin, emailVerified } from '../middleware/auth.js';
import {
  validateProfileUpdate,
  validatePasswordChange,
} from '../middleware/validation.js';
import { uploadProfilePhoto } from '../middleware/upload.js';
import path from 'path';
import fs from 'fs';

const router = express.Router();

const buildUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  location: user.location,
  bio: user.bio,
  profilePhoto: user.profilePhoto,
  role: user.role,
  isEmailVerified: user.isEmailVerified,
  status: user.status,
  canBuy: user.canBuy !== false,
  canSell: user.canSell !== false,
  settings: {
    notificationPreferences: {
      email: user.settings?.notificationPreferences?.email ?? true,
      messages: user.settings?.notificationPreferences?.messages ?? true,
      marketing: user.settings?.notificationPreferences?.marketing ?? false,
    },
    privacySettings: {
      profileVisibility: user.settings?.privacySettings?.profileVisibility ?? 'public',
      showOnlineStatus: user.settings?.privacySettings?.showOnlineStatus ?? true,
    },
  },
  createdAt: user.createdAt,
});

const removeUploadedFile = (filePath) => {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', protect, emailVerified, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.json({
      success: true,
      user: buildUserPayload(user),
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, emailVerified, validateProfileUpdate, uploadProfilePhoto, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const { name, email, phone, location, bio } = req.body;

    // Check if email is being changed and if it's already taken
    if (email && email.toLowerCase() !== user.email) {
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email is already in use',
        });
      }
      // If email is changed, require re-verification
      user.isEmailVerified = false;
      user.email = email.toLowerCase();
    }

    // Update fields
    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (location !== undefined) user.location = location;
    if (bio !== undefined) user.bio = bio;

    // Handle profile photo upload
    if (req.file) {
      // Delete old profile photo if exists
      if (user.profilePhoto) {
        const oldPhotoPath = path.join(process.env.UPLOAD_DIR || './uploads', path.basename(user.profilePhoto));
        if (fs.existsSync(oldPhotoPath)) {
          fs.unlinkSync(oldPhotoPath);
        }
      }
      user.profilePhoto = `/uploads/${req.file.filename}`;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: buildUserPayload(user),
    });
  } catch (error) {
    console.error('Update profile error:', error);
    
    // Delete uploaded file if update failed
    if (req.file) {
      const filePath = path.join(process.env.UPLOAD_DIR || './uploads', req.file.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    res.status(500).json({
      success: false,
      message: 'Server error during profile update',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/users/settings
// @desc    Update user notification and privacy settings
// @access  Private
router.patch('/settings', protect, emailVerified, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const { notificationPreferences = {}, privacySettings = {} } = req.body;

    if (privacySettings.profileVisibility && !['public', 'private'].includes(privacySettings.profileVisibility)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid profile visibility setting',
      });
    }

    user.settings = {
      notificationPreferences: {
        email: notificationPreferences.email ?? user.settings?.notificationPreferences?.email ?? true,
        messages: notificationPreferences.messages ?? user.settings?.notificationPreferences?.messages ?? true,
        marketing: notificationPreferences.marketing ?? user.settings?.notificationPreferences?.marketing ?? false,
      },
      privacySettings: {
        profileVisibility: privacySettings.profileVisibility ?? user.settings?.privacySettings?.profileVisibility ?? 'public',
        showOnlineStatus: privacySettings.showOnlineStatus ?? user.settings?.privacySettings?.showOnlineStatus ?? true,
      },
    };

    await user.save();

    res.json({
      success: true,
      message: 'Settings updated successfully',
      user: buildUserPayload(user),
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating settings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/users/change-password
// @desc    Change password
// @access  Private
router.post('/change-password', protect, emailVerified, validatePasswordChange, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during password change',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/users/request-password-change
// @desc    Request password change via email
// @access  Private
router.post('/request-password-change', protect, emailVerified, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Generate password reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save();

    // Import email function
    const { sendPasswordResetEmail } = await import('../utils/email.js');
    
    // Send password reset email
    const emailSent = await sendPasswordResetEmail(user.email, resetToken, user.name);

    if (!emailSent) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send password change email',
      });
    }

    res.json({
      success: true,
      message: 'Password change email sent. Please check your inbox.',
    });
  } catch (error) {
    console.error('Request password change error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   DELETE /api/users/account
// @desc    Delete current user account and related data
// @access  Private
router.delete('/account', protect, emailVerified, async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select('profilePhoto');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const ownedListings = await Listing.find({ seller: userId }).select('_id images');
    const listingIds = ownedListings.map((listing) => listing._id);

    for (const listing of ownedListings) {
      const images = Array.isArray(listing.images) ? listing.images : [];
      for (const image of images) {
        const imageUrl = image?.url;
        if (!imageUrl) {
          continue;
        }

        const filePath = path.join(process.env.UPLOAD_DIR || './uploads', path.basename(imageUrl));
        removeUploadedFile(filePath);
      }
    }

    if (listingIds.length > 0) {
      await User.updateMany(
        { savedListings: { $in: listingIds } },
        { $pull: { savedListings: { $in: listingIds } } }
      );
    }

    await Promise.all([
      Listing.deleteMany({ seller: userId }),
      Order.deleteMany({ $or: [{ buyer: userId }, { seller: userId }] }),
      Message.deleteMany({ $or: [{ sender: userId }, { recipient: userId }] }),
      Conversation.deleteMany({ participants: userId }),
      Review.deleteMany({ $or: [{ reviewer: userId }, { reviewee: userId }] }),
      Report.deleteMany({
        $or: [
          { reporter: userId },
          { reviewedBy: userId },
          { targetType: 'user', targetId: userId },
          ...(listingIds.length > 0 ? [{ targetType: 'listing', targetId: { $in: listingIds } }] : []),
        ],
      }),
    ]);

    if (user.profilePhoto) {
      const profilePhotoPath = path.join(process.env.UPLOAD_DIR || './uploads', path.basename(user.profilePhoto));
      removeUploadedFile(profilePhotoPath);
    }

    await User.findByIdAndDelete(userId);

    if (req.session) {
      await new Promise((resolve) => req.session.destroy(resolve));
    }

    res.clearCookie('connect.sid');
    res.json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting account',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/users/activity
// @desc    Get unified buyer/seller dashboard activity
// @access  Private
router.get('/activity', protect, emailVerified, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const userId = req.user._id;

    const [
      activeListings,
      soldListings,
      pausedListings,
      purchases,
      sales,
      pendingOrders,
      unreadMessages,
    ] = await Promise.all([
      Listing.countDocuments({ seller: userId, status: 'active' }),
      Listing.countDocuments({ seller: userId, status: 'sold' }),
      Listing.countDocuments({ seller: userId, status: 'paused' }),
      Order.countDocuments({ buyer: userId }),
      Order.countDocuments({ seller: userId }),
      Order.countDocuments({
        $or: [{ buyer: userId }, { seller: userId }],
        status: 'pending',
      }),
      Message.countDocuments({ recipient: userId, readAt: null }),
    ]);

    res.json({
      success: true,
      user: buildUserPayload(user),
      activity: {
        listings: {
          active: activeListings,
          sold: soldListings,
          paused: pausedListings,
        },
        orders: {
          purchases,
          sales,
          pending: pendingOrders,
        },
        messages: {
          unread: unreadMessages,
        },
      },
    });
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading activity',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;



