import express from 'express';
import Order from '../models/Order.js';
import Listing from '../models/Listing.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { protect, emailVerified } from '../middleware/auth.js';

const router = express.Router();

const userSnapshot = (user) => {
  if (!user || typeof user !== 'object') {
    return { id: user };
  }

  return {
    id: user._id,
    name: user.name,
    profilePhoto: user.profilePhoto || '',
  };
};

const orderPayload = (order) => ({
  id: order._id,
  listing: order.listing,
  buyer: userSnapshot(order.buyer),
  seller: userSnapshot(order.seller),
  itemSnapshot: order.itemSnapshot,
  status: order.status,
  deliveryAddress: order.deliveryAddress,
  notes: order.notes,
  createdAt: order.createdAt,
  updatedAt: order.updatedAt,
});

// @route   POST /api/orders
// @desc    Create a purchase order for a listing
// @access  Private
router.post('/', protect, emailVerified, async (req, res) => {
  try {
    const { listingId, quantity = 1, deliveryAddress, notes } = req.body;

    if (!listingId) {
      return res.status(400).json({
        success: false,
        message: 'listingId is required',
      });
    }

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'quantity must be an integer greater than 0',
      });
    }

    if (!req.user.canBuy) {
      return res.status(403).json({
        success: false,
        message: 'Buying is disabled for this account',
      });
    }

    const listing = await Listing.findById(listingId);
    if (!listing || listing.status !== 'active' || listing.moderationStatus !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Listing not available for purchase',
      });
    }

    if (listing.seller.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot purchase your own listing',
      });
    }

    if ((listing.availableQuantity || 0) < parsedQuantity) {
      return res.status(409).json({
        success: false,
        message: `Only ${listing.availableQuantity || 0} item(s) left in stock`,
      });
    }

    const updatedListing = await Listing.findOneAndUpdate(
      {
        _id: listing._id,
        status: 'active',
        moderationStatus: 'approved',
        availableQuantity: { $gte: parsedQuantity },
      },
      {
        $inc: { availableQuantity: -parsedQuantity },
      },
      {
        new: true,
      }
    );

    if (!updatedListing) {
      return res.status(409).json({
        success: false,
        message: 'Stock changed while placing order. Please try again.',
      });
    }

    if (updatedListing.availableQuantity <= 0 && updatedListing.status !== 'sold') {
      updatedListing.status = 'sold';
      await updatedListing.save();
    }

    const totalPrice = Number(updatedListing.price) * parsedQuantity;

    const order = await Order.create({
      listing: updatedListing._id,
      buyer: req.user._id,
      seller: updatedListing.seller,
      itemSnapshot: {
        listingId: updatedListing._id,
        title: updatedListing.title,
        coverImage: updatedListing.images?.find((img) => img.isCover)?.url || updatedListing.images?.[0]?.url || '',
        price: updatedListing.price,
        quantity: parsedQuantity,
        totalPrice,
      },
      deliveryAddress: deliveryAddress || '',
      notes: notes || '',
      status: 'delivered',
    });

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, updatedListing.seller], $size: 2 },
      listing: updatedListing._id,
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, updatedListing.seller],
        listing: updatedListing._id,
      });
    }

    const notificationText = `New order placed: ${parsedQuantity} x ${updatedListing.title}. Remaining stock: ${updatedListing.availableQuantity}.`;

    await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      recipient: updatedListing.seller,
      text: notificationText,
    });

    conversation.lastMessageText = notificationText;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order: orderPayload(order),
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/orders/my/purchases
// @desc    Get current user's purchases
// @access  Private
router.get('/my/purchases', protect, emailVerified, async (req, res) => {
  try {
    const orders = await Order.find({ buyer: req.user._id })
      .populate('buyer', 'name profilePhoto')
      .populate('seller', 'name profilePhoto')
      .sort({ createdAt: -1 });
    res.json({
      success: true,
      orders: orders.map(orderPayload),
    });
  } catch (error) {
    console.error('Get purchases error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading purchases',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/orders/my/sales
// @desc    Get current user's sales
// @access  Private
router.get('/my/sales', protect, emailVerified, async (req, res) => {
  try {
    const orders = await Order.find({ seller: req.user._id })
      .populate('buyer', 'name profilePhoto')
      .populate('seller', 'name profilePhoto')
      .sort({ createdAt: -1 });
    res.json({
      success: true,
      orders: orders.map(orderPayload),
    });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading sales',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/orders/:id/status
// @desc    Update order status (seller controls progression)
// @access  Private
router.patch('/:id/status', protect, emailVerified, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values are ${allowedStatuses.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const isSeller = order.seller.toString() === req.user._id.toString();
    const isBuyer = order.buyer.toString() === req.user._id.toString();
    if (!isSeller && !isBuyer) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to update this order',
      });
    }

    if (status === 'cancelled' && !isBuyer && !isSeller) {
      return res.status(403).json({
        success: false,
        message: 'Only buyer or seller can cancel order',
      });
    }

    if (['confirmed', 'shipped', 'delivered'].includes(status) && !isSeller) {
      return res.status(403).json({
        success: false,
        message: 'Only seller can set this order status',
      });
    }

    order.status = status;
    await order.save();

    if (status === 'delivered') {
      await Listing.findByIdAndUpdate(order.listing, { status: 'sold' });
    }

    if (status === 'cancelled') {
      await Listing.findByIdAndUpdate(order.listing, { status: 'active' });
    }

    res.json({
      success: true,
      message: 'Order status updated successfully',
      order: orderPayload(order),
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating order status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;