import mongoose from 'mongoose';

const listingImageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
    trim: true,
  },
  isCover: {
    type: Boolean,
    default: false,
  },
}, { _id: false });

const sellerSnapshotSchema = new mongoose.Schema({
  id: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  profilePhoto: {
    type: String,
    default: '',
  },
  location: {
    type: String,
    default: '',
  },
}, { _id: false });

const campaignSnapshotSchema = new mongoose.Schema({
  id: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  slug: {
    type: String,
    required: true,
    trim: true,
  },
}, { _id: false });

const listingSchema = new mongoose.Schema({
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  sellerSnapshot: {
    type: sellerSnapshotSchema,
    required: true,
  },
  campaignSnapshot: {
    type: campaignSnapshotSchema,
    default: null,
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [120, 'Title cannot exceed 120 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
    index: true,
  },
  brand: {
    type: String,
    trim: true,
    default: '',
  },
  size: {
    type: String,
    trim: true,
    default: '',
  },
  color: {
    type: String,
    trim: true,
    default: '',
  },
  condition: {
    type: String,
    enum: ['like-new', 'excellent', 'good', 'fair'],
    required: [true, 'Condition is required'],
    index: true,
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true,
    index: true,
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [1, 'Price must be greater than zero'],
    index: true,
  },
  availableQuantity: {
    type: Number,
    required: [true, 'Available quantity is required'],
    min: [0, 'Available quantity cannot be negative'],
    default: 1,
    index: true,
  },
  totalQuantity: {
    type: Number,
    required: true,
    min: [1, 'Total quantity must be at least 1'],
    default: 1,
  },
  originalPrice: {
    type: Number,
    min: [0, 'Original price cannot be negative'],
    default: null,
  },
  negotiable: {
    type: Boolean,
    default: true,
  },
  images: {
    type: [listingImageSchema],
    validate: {
      validator: (value) => Array.isArray(value) && value.length > 0,
      message: 'At least one image is required',
    },
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'sold', 'blocked', 'deleted'],
    default: 'active',
    index: true,
  },
  moderationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    index: true,
  },
  moderationNote: {
    type: String,
    trim: true,
    maxlength: 500,
    default: '',
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  reviewedAt: {
    type: Date,
    default: null,
  },
  viewsCount: {
    type: Number,
    default: 0,
  },
  favoritesCount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

listingSchema.index({ title: 'text', description: 'text', category: 'text', brand: 'text' });
listingSchema.index({ status: 1, createdAt: -1 });
listingSchema.index({ moderationStatus: 1, status: 1, createdAt: -1 });
listingSchema.index({ seller: 1, status: 1, createdAt: -1 });
listingSchema.index({ 'campaignSnapshot.id': 1, status: 1, moderationStatus: 1, createdAt: -1 });

const Listing = mongoose.model('Listing', listingSchema);

export default Listing;