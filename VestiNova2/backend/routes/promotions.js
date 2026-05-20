import express from 'express';
import Promotion from '../models/Promotion.js';
import Listing from '../models/Listing.js';
import Payment from '../models/Payment.js';
import { protect, emailVerified } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Promotion tier configurations
const PROMOTION_TIERS = {
  bronze: { days: 3, cost: 299, label: 'Bronze' },
  silver: { days: 7, cost: 699, label: 'Silver' },
  gold: { days: 30, cost: 1999, label: 'Gold' },
};

// @route   GET /api/promotions/tiers
// @desc    Get available promotion tiers and pricing
// @access  Public
router.get('/tiers', (req, res) => {
  try {
    const tiers = Object.entries(PROMOTION_TIERS).map(([key, value]) => ({
      tier: key,
      days: value.days,
      cost: value.cost,
      currency: 'PKR',
      label: value.label,
      benefits: [
        'Appears at top of search results',
        'Highlighted promotion badge',
        `${value.days} days countdown timer`,
      ],
    }));

    res.json({ success: true, tiers });
  } catch (error) {
    console.error('Get tiers error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   POST /api/promotions/purchase
// @desc    Purchase a promotion for a listing
// @access  Private
router.post('/purchase', protect, emailVerified, async (req, res) => {
  try {
    const { listingId, tier } = req.body;

    if (!listingId || !tier || !PROMOTION_TIERS[tier]) {
      return res.status(400).json({
        success: false,
        message: 'listingId and valid tier are required',
      });
    }

    // Verify listing exists and belongs to user
    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    if (listing.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only promote your own listings',
      });
    }

    if (listing.status === 'deleted') {
      return res.status(400).json({
        success: false,
        message: 'Cannot promote a deleted listing',
      });
    }

    // Check if listing already has active promotion
    const existingPromotion = await Promotion.findOne({
      listing: listingId,
      status: 'active',
      expiresAt: { $gt: new Date() },
    });

    if (existingPromotion) {
      return res.status(400).json({
        success: false,
        message: 'This listing already has an active promotion',
      });
    }

    const tierConfig = PROMOTION_TIERS[tier];
    const cost = tierConfig.cost;

    // Create payment record
    const payment = await Payment.create({
      user: req.user._id,
      amount: cost,
      currency: 'PKR',
      purpose: 'listing_promotion',
      metadata: { listingId, tier },
      status: 'pending',
    });

    res.json({
      success: true,
      paymentId: payment._id,
      amount: cost,
      currency: 'PKR',
      tier,
    });
  } catch (error) {
    console.error('Purchase promotion error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   POST /api/promotions/confirm/:paymentId
// @desc    Confirm promotion payment and activate it
// @access  Private
router.post('/confirm/:paymentId', protect, emailVerified, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { listingId, tier } = payment.metadata || {};
    if (!listingId || !tier || !PROMOTION_TIERS[tier]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid promotion metadata',
      });
    }

    // Verify listing still exists
    const listing = await Listing.findById(listingId);
    if (!listing || listing.seller.toString() !== req.user._id.toString()) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    // Simulate payment confirmation
    payment.status = 'paid';
    await payment.save();

    // Create promotion record
    const tierConfig = PROMOTION_TIERS[tier];
    const now = new Date();
    const expiresAt = new Date(now.getTime() + tierConfig.days * 24 * 60 * 60 * 1000);

    const promotion = await Promotion.create({
      listing: listingId,
      seller: req.user._id,
      tier,
      cost: tierConfig.cost,
      currency: 'PKR',
      startDate: now,
      expiresAt,
      status: 'active',
      paymentId: payment._id,
    });

    res.json({
      success: true,
      promotion: {
        promotionId: promotion._id,
        tier: promotion.tier,
        startDate: promotion.startDate,
        expiresAt: promotion.expiresAt,
        daysLeft: tierConfig.days,
      },
    });
  } catch (error) {
    console.error('Confirm promotion error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/promotions/my
// @desc    Get current user's promotions
// @access  Private
router.get('/my', protect, emailVerified, async (req, res) => {
  try {
    const promotions = await Promotion.find({ seller: req.user._id })
      .populate('listing', 'title price images')
      .sort({ startDate: -1 });

    const now = new Date();
    const active = promotions.filter((p) => p.status === 'active' && p.expiresAt > now);
    const expired = promotions.filter((p) => p.status === 'expired' || p.expiresAt <= now);

    res.json({
      success: true,
      active: active.map((p) => ({
        promotionId: p._id,
        listing: p.listing,
        tier: p.tier,
        startDate: p.startDate,
        expiresAt: p.expiresAt,
        daysLeft: Math.ceil((p.expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)),
        cost: p.cost,
      })),
      expired: expired.map((p) => ({
        promotionId: p._id,
        listing: p.listing,
        tier: p.tier,
        expiredAt: p.expiresAt,
        cost: p.cost,
      })),
    });
  } catch (error) {
    console.error('Get my promotions error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/promotions/listing/:listingId
// @desc    Get active promotion for a specific listing
// @access  Public
router.get('/listing/:listingId', async (req, res) => {
  try {
    const promotion = await Promotion.findOne({
      listing: req.params.listingId,
      status: 'active',
      expiresAt: { $gt: new Date() },
    });

    if (!promotion) {
      return res.json({ success: true, promotion: null });
    }

    const now = new Date();
    res.json({
      success: true,
      promotion: {
        tier: promotion.tier,
        startDate: promotion.startDate,
        expiresAt: promotion.expiresAt,
        daysLeft: Math.ceil((promotion.expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)),
      },
    });
  } catch (error) {
    console.error('Get listing promotion error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   POST /api/promotions/cancel/:promotionId
// @desc    Cancel an active promotion (optional - refund logic not implemented)
// @access  Private
router.post('/cancel/:promotionId', protect, emailVerified, async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.promotionId);

    if (!promotion) {
      return res.status(404).json({ success: false, message: 'Promotion not found' });
    }

    if (promotion.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (promotion.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Only active promotions can be cancelled',
      });
    }

    promotion.status = 'cancelled';
    await promotion.save();

    res.json({
      success: true,
      message: 'Promotion cancelled successfully',
    });
  } catch (error) {
    console.error('Cancel promotion error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/admin/promotions/cleanup
// @desc    Mark expired promotions as expired (call via cron job)
// @access  Private/Admin
router.get('/cleanup', protect, async (req, res) => {
  try {
    const now = new Date();
    const result = await Promotion.updateMany(
      { status: 'active', expiresAt: { $lte: now } },
      { status: 'expired' }
    );

    res.json({
      success: true,
      message: `${result.modifiedCount} promotions marked as expired`,
    });
  } catch (error) {
    console.error('Cleanup promotions error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   POST /api/promotions/create-with-receipt
// @desc    Create promotion with receipt image (no payment processing)
// @access  Private
router.post('/create-with-receipt', protect, emailVerified, upload.single('receipt'), async (req, res) => {
  try {
    const { listingId, tier } = req.body;

    // Validate inputs
    if (!listingId || !tier || !PROMOTION_TIERS[tier]) {
      return res.status(400).json({
        success: false,
        message: 'listingId, valid tier, and receipt are required',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Receipt image is required',
      });
    }

    // Verify listing exists and belongs to user
    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    if (listing.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only promote your own listings',
      });
    }

    if (listing.status === 'deleted') {
      return res.status(400).json({
        success: false,
        message: 'Cannot promote a deleted listing',
      });
    }

    // Check if listing already has active promotion
    const existingPromotion = await Promotion.findOne({
      listing: listingId,
      status: 'active',
      expiresAt: { $gt: new Date() },
    });

    if (existingPromotion) {
      return res.status(400).json({
        success: false,
        message: 'This listing already has an active promotion',
      });
    }

    const tierConfig = PROMOTION_TIERS[tier];
    const now = new Date();
    const expiresAt = new Date(now.getTime() + tierConfig.days * 24 * 60 * 60 * 1000);

    // Store receipt file path
    const receiptPath = req.file.path || `/uploads/${req.file.filename}`;

    // Create promotion record with receipt reference
    const promotion = await Promotion.create({
      listing: listingId,
      seller: req.user._id,
      tier,
      cost: tierConfig.cost,
      currency: 'PKR',
      startDate: now,
      expiresAt,
      status: 'active',
      receiptPath, // Store receipt image path
      receiptUploadedAt: now,
    });

    res.json({
      success: true,
      promotion: {
        promotionId: promotion._id,
        tier: promotion.tier,
        startDate: promotion.startDate,
        expiresAt: promotion.expiresAt,
        daysLeft: tierConfig.days,
        receiptPath,
      },
    });
  } catch (error) {
    console.error('Create promotion with receipt error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

export default router;
