import mongoose from 'mongoose';

const saleCampaignSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [120, 'Title cannot exceed 120 characters'],
  },
  slug: {
    type: String,
    required: [true, 'Slug is required'],
    unique: true,
    trim: true,
    lowercase: true,
    index: true,
  },
  subtitle: {
    type: String,
    required: [true, 'Subtitle is required'],
    trim: true,
    maxlength: [200, 'Subtitle cannot exceed 200 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
    default: '',
  },
  bannerImage: {
    type: String,
    trim: true,
    default: '',
  },
  backgroundGradient: {
    type: String,
    trim: true,
    default: 'from-pink-500 via-purple-500 to-indigo-500',
  },
  buttonLabel: {
    type: String,
    trim: true,
    default: 'Shop Now',
  },
  categoryFilters: {
    type: [String],
    default: [],
  },
  minDiscount: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'scheduled', 'ended'],
    default: 'draft',
    index: true,
  },
  startDate: {
    type: Date,
    default: null,
  },
  endDate: {
    type: Date,
    default: null,
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, {
  timestamps: true,
});

saleCampaignSchema.index({ status: 1, startDate: 1, endDate: 1, sortOrder: 1 });

const SaleCampaign = mongoose.model('SaleCampaign', saleCampaignSchema);

export default SaleCampaign;