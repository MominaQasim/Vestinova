import express from 'express';
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import { protect, emailVerified } from '../middleware/auth.js';

const router = express.Router();

const userSnapshot = (user) => {
  if (!user || typeof user !== 'object') return null;

  return {
    id: user._id,
    name: user.name,
    profilePhoto: user.profilePhoto || '',
  };
};

const reviewPayload = (review) => ({
  id: review._id,
  order: review.order,
  reviewer: userSnapshot(review.reviewer) || { id: review.reviewer },
  reviewee: userSnapshot(review.reviewee) || { id: review.reviewee },
  type: review.type,
  rating: review.rating,
  comment: review.comment,
  createdAt: review.createdAt,
  updatedAt: review.updatedAt,
});

// @route   GET /api/reviews/user/:userId
// @desc    Get a user's review summary and latest reviews
// @access  Public
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid userId',
      });
    }

    const [reviews, summary] = await Promise.all([
      Review.find({ reviewee: userId })
        .populate('reviewer', 'name profilePhoto')
        .populate('reviewee', 'name profilePhoto')
        .sort({ createdAt: -1 })
        .limit(limit),
      Review.aggregate([
        { $match: { reviewee: new mongoose.Types.ObjectId(userId) } },
        {
          $group: {
            _id: '$reviewee',
            avgRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
    ]);

    const aggregate = summary[0] || { avgRating: 0, totalReviews: 0 };

    res.json({
      success: true,
      summary: {
        averageRating: Number((aggregate.avgRating || 0).toFixed(1)),
        totalReviews: aggregate.totalReviews || 0,
      },
      reviews: reviews.map(reviewPayload),
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading reviews',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/reviews/my/received
// @desc    Get current user's received reviews
// @access  Private
router.get('/my/received', protect, emailVerified, async (req, res) => {
  try {
    const reviews = await Review.find({ reviewee: req.user._id })
      .populate('reviewer', 'name profilePhoto')
      .populate('reviewee', 'name profilePhoto')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      reviews: reviews.map(reviewPayload),
    });
  } catch (error) {
    console.error('Get received reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading your received reviews',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/reviews/my/given
// @desc    Get current user's submitted reviews
// @access  Private
router.get('/my/given', protect, emailVerified, async (req, res) => {
  try {
    const reviews = await Review.find({ reviewer: req.user._id })
      .populate('reviewer', 'name profilePhoto')
      .populate('reviewee', 'name profilePhoto')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      success: true,
      reviews: reviews.map(reviewPayload),
    });
  } catch (error) {
    console.error('Get given reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading your submitted reviews',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/reviews
// @desc    Leave a review for delivered order participants
// @access  Private
router.post('/', protect, emailVerified, async (req, res) => {
  try {
    const { orderId, rating, comment = '' } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'orderId is required',
      });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be an integer between 1 and 5',
      });
    }

    const cleanComment = String(comment || '').trim();
    if (cleanComment.length > 0 && cleanComment.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Comment must be at least 10 characters when provided',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Reviews are allowed only after delivery',
      });
    }

    const isBuyer = order.buyer.toString() === req.user._id.toString();
    const isSeller = order.seller.toString() === req.user._id.toString();

    if (!isBuyer && !isSeller) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to review this order',
      });
    }

    const reviewee = isBuyer ? order.seller : order.buyer;
    const type = isBuyer ? 'buyer-to-seller' : 'seller-to-buyer';

    const existing = await Review.findOne({
      order: order._id,
      reviewer: req.user._id,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this order',
      });
    }

    const review = await Review.create({
      order: order._id,
      reviewer: req.user._id,
      reviewee,
      type,
      rating: numericRating,
      comment: cleanComment,
    });

    const populatedReview = await Review.findById(review._id)
      .populate('reviewer', 'name profilePhoto')
      .populate('reviewee', 'name profilePhoto');

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      review: reviewPayload(populatedReview),
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;
