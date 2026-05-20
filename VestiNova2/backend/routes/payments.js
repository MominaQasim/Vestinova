import express from 'express';
import Payment from '../models/Payment.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Simple commission calculation helper
const calculateCommission = ({ price, priority }) => {
  const base = 50; // flat base PKR
  const percentByPriority = {
    standard: 0,
    featured: 0.05,
    urgent: 0.1,
  };

  const rate = percentByPriority[priority] ?? 0;
  const percentAmount = Math.round(price * rate);
  return Math.max(base + percentAmount, 0);
};

// @route POST /api/payments/estimate-commission
// @desc  Estimate commission for a listing
// @access Private
router.post('/estimate-commission', protect, async (req, res) => {
  try {
    const { price, priorityLabel } = req.body;
    const normalizedPrice = Number(price || 0);
    const priority = ['standard', 'featured', 'urgent'].includes(String(priorityLabel || '')) ? String(priorityLabel) : 'standard';

    const amount = calculateCommission({ price: normalizedPrice, priority });

    res.json({ success: true, amount, currency: 'PKR' });
  } catch (error) {
    console.error('Estimate commission error:', error);
    res.status(500).json({ success: false, message: 'Server error estimating commission' });
  }
});

// @route POST /api/payments/create-commission
// @desc  Create a payment record for the commission (simulated)
// @access Private
router.post('/create-commission', protect, async (req, res) => {
  try {
    const { price, priorityLabel, purposeMeta } = req.body;
    const normalizedPrice = Number(price || 0);
    const priority = ['standard', 'featured', 'urgent'].includes(String(priorityLabel || '')) ? String(priorityLabel) : 'standard';

    const amount = calculateCommission({ price: normalizedPrice, priority });

    const payment = await Payment.create({
      user: req.user._id,
      amount,
      currency: 'PKR',
      purpose: 'listing_commission',
      metadata: { priority, purposeMeta: purposeMeta || {} },
      status: 'pending',
    });

    res.json({ success: true, paymentId: payment._id, amount, currency: payment.currency });
  } catch (error) {
    console.error('Create commission error:', error);
    res.status(500).json({ success: false, message: 'Server error creating commission' });
  }
});

// @route POST /api/payments/confirm/:id
// @desc  Confirm (simulate) a payment record as paid
// @access Private
router.post('/confirm/:id', protect, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }
    if (payment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not allowed' });
    }

    // In a real integration, verify provider webhook / client secret
    payment.status = 'paid';
    await payment.save();

    res.json({ success: true, paymentId: payment._id, status: payment.status });
  } catch (error) {
    console.error('Confirm payment error:', error);
    res.status(500).json({ success: false, message: 'Server error confirming payment' });
  }
});

export default router;
