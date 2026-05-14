import express from 'express';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Report from '../models/Report.js';
import SaleCampaign from '../models/SaleCampaign.js';
import { protect, admin, emailVerified } from '../middleware/auth.js';
import { uploadCampaignBanner } from '../middleware/upload.js';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(protect);
router.use(emailVerified);
router.use(admin);

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private/Admin
router.get('/users', async (req, res) => {
  try {
    const { search, status, role, page = 1, limit = 10 } = req.query;

    // Build query
    const query = {};
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    if (role && role !== 'all') {
      query.role = role;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get users with pagination
    const users = await User.find(query)
      .select('-password -emailVerificationToken -passwordResetToken')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    // Get total count
    const total = await User.countDocuments(query);

    res.json({
      success: true,
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/admin/users/:id
// @desc    Get user by ID
// @access  Private/Admin
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -emailVerificationToken -passwordResetToken');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete user
// @access  Private/Admin
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      });
    }

    // Delete profile photo if exists
    if (user.profilePhoto) {
      const photoPath = path.join(process.env.UPLOAD_DIR || './uploads', path.basename(user.profilePhoto));
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/admin/users/:id/status
// @desc    Update user status
// @access  Private/Admin
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { status } = req.body;

    if (!['active', 'inactive', 'blocked'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be "active", "inactive", or "blocked"',
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.user._id.toString() && ['inactive', 'blocked'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot disable your own account',
      });
    }

    user.status = status;
    await user.save();

    res.json({
      success: true,
      message: `User status updated to ${status} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/admin/stats
// @desc    Get admin dashboard stats
// @access  Private/Admin
router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const verifiedUsers = await User.countDocuments({ isEmailVerified: true });
    const adminUsers = await User.countDocuments({ role: 'admin' });
    const pendingListings = await Listing.countDocuments({ moderationStatus: 'pending', status: { $ne: 'deleted' } });
    const totalCampaigns = await SaleCampaign.countDocuments();
    const activeCampaigns = await SaleCampaign.countDocuments({ status: 'active' });

    // Get users created this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const newUsersThisMonth = await User.countDocuments({
      createdAt: { $gte: startOfMonth },
    });

    res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        verifiedUsers,
        adminUsers,
        newUsersThisMonth,
        pendingListings,
        totalCampaigns,
        activeCampaigns,
      },
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/admin/listings/review
// @desc    Get listings for admin review
// @access  Private/Admin
router.get('/listings/review', async (req, res) => {
  try {
    const { moderationStatus = 'pending', page = 1, limit = 20 } = req.query;
    const allowedStatuses = ['pending', 'approved', 'rejected', 'all'];

    if (!allowedStatuses.includes(moderationStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid moderationStatus filter',
      });
    }

    const query = { status: { $ne: 'deleted' } };
    if (moderationStatus !== 'all') {
      query.moderationStatus = moderationStatus;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      Listing.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Listing.countDocuments(query),
    ]);

    res.json({
      success: true,
      listings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get listings for review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading listings for review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/admin/listings/:id/review
// @desc    Approve or reject a listing
// @access  Private/Admin
router.patch('/listings/:id/review', async (req, res) => {
  try {
    const { decision, note = '' } = req.body;

    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be approved or rejected',
      });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing || listing.status === 'deleted') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    listing.moderationStatus = decision;
    listing.moderationNote = note;
    listing.reviewedBy = req.user._id;
    listing.reviewedAt = new Date();

    if (decision === 'approved') {
      listing.status = 'active';
    }

    if (decision === 'rejected') {
      listing.status = 'paused';
    }

    await listing.save();

    res.json({
      success: true,
      message: `Listing ${decision} successfully`,
      listing,
    });
  } catch (error) {
    console.error('Review listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while reviewing listing',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/admin/reports
// @desc    Get reports with optional status/target filters
// @access  Private/Admin
router.get('/reports', async (req, res) => {
  try {
    const { status = 'all', targetType = 'all', page = 1, limit = 20 } = req.query;
    const allowedStatuses = ['open', 'in-review', 'resolved', 'dismissed', 'all'];
    const allowedTargetTypes = ['listing', 'user', 'message', 'all'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status filter',
      });
    }

    if (!allowedTargetTypes.includes(targetType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid targetType filter',
      });
    }

    const query = {};
    if (status !== 'all') query.status = status;
    if (targetType !== 'all') query.targetType = targetType;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [reports, total] = await Promise.all([
      Report.find(query)
        .populate('reporter', 'name email')
        .populate('reviewedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Report.countDocuments(query),
    ]);

    res.json({
      success: true,
      reports,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading reports',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/admin/reports/:id/status
// @desc    Update report status
// @access  Private/Admin
router.patch('/reports/:id/status', async (req, res) => {
  try {
    const { status, adminNote = '' } = req.body;
    const allowedStatuses = ['open', 'in-review', 'resolved', 'dismissed'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values are ${allowedStatuses.join(', ')}`,
      });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found',
      });
    }

    report.status = status;
    report.adminNote = String(adminNote || '').trim();
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    await report.save();

    res.json({
      success: true,
      message: 'Report status updated successfully',
      report,
    });
  } catch (error) {
    console.error('Update report status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating report status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

const campaignPayload = (campaign) => ({
  id: campaign._id,
  title: campaign.title,
  slug: campaign.slug,
  subtitle: campaign.subtitle,
  description: campaign.description,
  bannerImage: campaign.bannerImage,
  backgroundGradient: campaign.backgroundGradient,
  buttonLabel: campaign.buttonLabel,
  categoryFilters: campaign.categoryFilters,
  minDiscount: campaign.minDiscount,
  status: campaign.status,
  startDate: campaign.startDate,
  endDate: campaign.endDate,
  sortOrder: campaign.sortOrder,
  createdAt: campaign.createdAt,
  updatedAt: campaign.updatedAt,
});

const normalizeCampaignPayload = (body) => ({
  title: String(body.title || '').trim(),
  slug: String(body.slug || '').trim().toLowerCase(),
  subtitle: String(body.subtitle || '').trim(),
  description: String(body.description || '').trim(),
  bannerImage: String(body.bannerImage || '').trim(),
  backgroundGradient: String(body.backgroundGradient || 'from-pink-500 via-purple-500 to-indigo-500').trim(),
  buttonLabel: String(body.buttonLabel || 'Shop Now').trim(),
  categoryFilters: Array.isArray(body.categoryFilters)
    ? body.categoryFilters.map((category) => String(category).trim()).filter(Boolean)
    : String(body.categoryFilters || '')
        .split(',')
        .map((category) => category.trim())
        .filter(Boolean),
  minDiscount: body.minDiscount === undefined || body.minDiscount === '' ? 0 : Number(body.minDiscount),
  status: String(body.status || 'draft').trim(),
  startDate: body.startDate ? new Date(body.startDate) : null,
  endDate: body.endDate ? new Date(body.endDate) : null,
  sortOrder: body.sortOrder === undefined || body.sortOrder === '' ? 0 : Number(body.sortOrder),
});

const buildCampaignSlug = (title, explicitSlug = '') => {
  const base = explicitSlug || title;
  return String(base)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `campaign-${Date.now()}`;
};

// @route   GET /api/admin/campaigns
// @desc    Get sale campaigns
// @access  Private/Admin
router.get('/campaigns', async (req, res) => {
  try {
    const { status = 'all' } = req.query;
    const query = {};

    if (status !== 'all') {
      query.status = status;
    }

    const campaigns = await SaleCampaign.find(query).sort({ sortOrder: 1, createdAt: -1 });

    res.json({
      success: true,
      campaigns: campaigns.map(campaignPayload),
    });
  } catch (error) {
    console.error('Get campaigns error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading campaigns',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/admin/campaigns
// @desc    Create sale campaign
// @access  Private/Admin
router.post('/campaigns', uploadCampaignBanner, async (req, res) => {
  try {
    const payload = normalizeCampaignPayload(req.body);

    if (!payload.title || !payload.subtitle) {
      return res.status(400).json({
        success: false,
        message: 'Title and subtitle are required',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Campaign banner image is required',
      });
    }

    const slug = buildCampaignSlug(payload.title, payload.slug);
    const existing = await SaleCampaign.findOne({ slug });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A campaign with this slug already exists',
      });
    }

    const campaign = new SaleCampaign({
      ...payload,
      slug,
      bannerImage: `/uploads/${req.file.filename}`,
      createdBy: req.user._id,
    });

    await campaign.save();

    res.status(201).json({
      success: true,
      message: 'Campaign created successfully',
      campaign: campaignPayload(campaign),
    });
  } catch (error) {
    console.error('Create campaign error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating campaign',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/admin/campaigns/:id
// @desc    Update sale campaign
// @access  Private/Admin
router.patch('/campaigns/:id', uploadCampaignBanner, async (req, res) => {
  try {
    const campaign = await SaleCampaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found',
      });
    }

    const payload = normalizeCampaignPayload(req.body);

    if (payload.title) campaign.title = payload.title;
    if (payload.subtitle) campaign.subtitle = payload.subtitle;
    if (payload.description !== undefined) campaign.description = payload.description;
    if (payload.backgroundGradient) campaign.backgroundGradient = payload.backgroundGradient;
    if (payload.buttonLabel) campaign.buttonLabel = payload.buttonLabel;
    if (Array.isArray(payload.categoryFilters)) campaign.categoryFilters = payload.categoryFilters;
    if (!Number.isNaN(payload.minDiscount)) campaign.minDiscount = payload.minDiscount;
    if (payload.status) campaign.status = payload.status;
    if (payload.startDate !== undefined) campaign.startDate = payload.startDate;
    if (payload.endDate !== undefined) campaign.endDate = payload.endDate;
    if (!Number.isNaN(payload.sortOrder)) campaign.sortOrder = payload.sortOrder;
    if (req.file) campaign.bannerImage = `/uploads/${req.file.filename}`;

    if (req.body.slug !== undefined) {
      const nextSlug = buildCampaignSlug(payload.title || campaign.title, payload.slug);
      const slugExists = await SaleCampaign.findOne({ slug: nextSlug, _id: { $ne: campaign._id } });
      if (slugExists) {
        return res.status(400).json({
          success: false,
          message: 'A campaign with this slug already exists',
        });
      }
      campaign.slug = nextSlug;
    }

    await campaign.save();

    res.json({
      success: true,
      message: 'Campaign updated successfully',
      campaign: campaignPayload(campaign),
    });
  } catch (error) {
    console.error('Update campaign error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating campaign',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   DELETE /api/admin/campaigns/:id
// @desc    Delete sale campaign
// @access  Private/Admin
router.delete('/campaigns/:id', async (req, res) => {
  try {
    const campaign = await SaleCampaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found',
      });
    }

    await SaleCampaign.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Campaign deleted successfully',
    });
  } catch (error) {
    console.error('Delete campaign error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting campaign',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;
