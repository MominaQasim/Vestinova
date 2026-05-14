import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  targetType: {
    type: String,
    enum: ['listing', 'user', 'message'],
    required: true,
    index: true,
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true,
  },
  targetSnapshot: {
    type: {
      id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
      },
      title: {
        type: String,
        default: '',
      },
      subtitle: {
        type: String,
        default: '',
      },
    },
    default: null,
  },
  reason: {
    type: String,
    enum: ['fraud', 'counterfeit', 'abuse', 'spam', 'other'],
    required: true,
  },
  details: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: '',
  },
  status: {
    type: String,
    enum: ['open', 'in-review', 'resolved', 'dismissed'],
    default: 'open',
    index: true,
  },
  adminNote: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: '',
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  reviewedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

reportSchema.index({ targetType: 1, targetId: 1, status: 1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;