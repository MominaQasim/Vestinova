import mongoose from 'mongoose';

const promotionSchema = new mongoose.Schema({
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    required: true,
    index: true,
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  tier: {
    type: String,
    enum: ['bronze', 'silver', 'gold'],
    required: true,
    index: true,
  },
  cost: {
    type: Number,
    required: true,
    min: [0, 'Cost must be >= 0'],
  },
  currency: {
    type: String,
    default: 'PKR',
  },
  startDate: {
    type: Date,
    default: () => new Date(),
    index: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled'],
    default: 'active',
    index: true,
  },
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
    default: null,
  },
  receiptPath: {
    type: String,
    default: null,
    description: 'Path to uploaded receipt image for manual verification',
  },
  receiptUploadedAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

// Index for finding active promotions
promotionSchema.index({ status: 1, expiresAt: 1 });
promotionSchema.index({ seller: 1, status: 1, createdAt: -1 });
promotionSchema.index({ listing: 1, status: 1 });

const Promotion = mongoose.model('Promotion', promotionSchema);

export default Promotion;
