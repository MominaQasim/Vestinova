import express from 'express';
import Listing from '../models/Listing.js';
import User from '../models/User.js';
import SaleCampaign from '../models/SaleCampaign.js';
import { protect, emailVerified } from '../middleware/auth.js';
import { uploadListingImages } from '../middleware/upload.js';

const router = express.Router();

const isCampaignLive = (campaign) => {
  const now = Date.now();
  const startsAt = campaign.startDate ? new Date(campaign.startDate).getTime() : null;
  const endsAt = campaign.endDate ? new Date(campaign.endDate).getTime() : null;

  if (campaign.status !== 'active') {
    return false;
  }

  if (startsAt && now < startsAt) {
    return false;
  }

  if (endsAt && now > endsAt) {
    return false;
  }

  return true;
};

const listingPayload = (listing) => ({
  id: listing._id,
  seller: listing.seller,
  sellerSnapshot: listing.sellerSnapshot,
  campaignSnapshot: listing.campaignSnapshot,
  sellFaster: listing.sellFaster,
  title: listing.title,
  description: listing.description,
  category: listing.category,
  brand: listing.brand,
  size: listing.size,
  color: listing.color,
  condition: listing.condition,
  city: listing.city,
  price: listing.price,
  availableQuantity: listing.availableQuantity,
  totalQuantity: listing.totalQuantity,
  originalPrice: listing.originalPrice,
  negotiable: listing.negotiable,
  images: listing.images,
  status: listing.status,
  moderationStatus: listing.moderationStatus,
  moderationNote: listing.moderationNote,
  reviewedAt: listing.reviewedAt,
  viewsCount: listing.viewsCount,
  favoritesCount: listing.favoritesCount,
  createdAt: listing.createdAt,
  updatedAt: listing.updatedAt,
});

// @route   GET /api/listings
// @desc    Get active listings with search and filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      search,
      category,
      brand,
      city,
      condition,
      minPrice,
      maxPrice,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const query = { status: 'active', moderationStatus: 'approved' };

    if (search && search.trim()) {
      query.$text = { $search: search.trim() };
    }

    if (category && category !== 'all') query.category = category;
    if (brand && brand !== 'all') query.brand = brand;
    if (city && city !== 'all') query.city = city;
    if (condition && condition !== 'all') query.condition = condition;

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    let sortConfig = { createdAt: -1 };
    if (sort === 'price-asc') sortConfig = { price: 1 };
    if (sort === 'price-desc') sortConfig = { price: -1 };
    if (sort === 'oldest') sortConfig = { createdAt: 1 };

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 50);
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      Listing.find(query)
        .sort(sortConfig)
        .skip(skip)
        .limit(limitNum),
      Listing.countDocuments(query),
    ]);

    res.json({
      success: true,
      listings: listings.map(listingPayload),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading listings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/listings/my/listings
// @desc    Get current user's listings
// @access  Private
router.get('/my/listings', protect, emailVerified, async (req, res) => {
  try {
    const listings = await Listing.find({
      seller: req.user._id,
      status: { $ne: 'deleted' },
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      listings: listings.map(listingPayload),
    });
  } catch (error) {
    console.error('Get my listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading your listings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/listings/my/saved
// @desc    Get current user's saved listings
// @access  Private
router.get('/my/saved', protect, emailVerified, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('savedListings');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const savedIds = Array.isArray(user.savedListings) ? user.savedListings : [];
    const listings = await Listing.find({
      _id: { $in: savedIds },
      status: { $ne: 'deleted' },
      moderationStatus: 'approved',
    }).sort({ createdAt: -1 });

    const existingIdSet = new Set(listings.map((item) => item._id.toString()));
    const cleanedSavedIds = savedIds.filter((id) => existingIdSet.has(id.toString()));
    if (cleanedSavedIds.length !== savedIds.length) {
      user.savedListings = cleanedSavedIds;
      await user.save();
    }

    res.json({
      success: true,
      listings: listings.map(listingPayload),
    });
  } catch (error) {
    console.error('Get saved listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading saved listings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/listings/:id/save
// @desc    Toggle save/unsave listing for current user
// @access  Private
router.patch('/:id/save', protect, emailVerified, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing || listing.status === 'deleted' || listing.moderationStatus !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    if (listing.seller.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot save your own listing',
      });
    }

    const user = await User.findById(req.user._id).select('savedListings');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const alreadySaved = user.savedListings.some((id) => id.toString() === listing._id.toString());

    if (alreadySaved) {
      user.savedListings = user.savedListings.filter((id) => id.toString() !== listing._id.toString());
      await user.save();

      await Listing.findByIdAndUpdate(listing._id, {
        $inc: { favoritesCount: -1 },
      });

      const refreshed = await Listing.findById(listing._id);
      if (refreshed && refreshed.favoritesCount < 0) {
        refreshed.favoritesCount = 0;
        await refreshed.save();
      }

      return res.json({
        success: true,
        isSaved: false,
        favoritesCount: Math.max((refreshed?.favoritesCount ?? listing.favoritesCount) || 0, 0),
        message: 'Listing removed from saved items',
      });
    }

    user.savedListings.push(listing._id);
    await user.save();

    const refreshed = await Listing.findByIdAndUpdate(
      listing._id,
      { $inc: { favoritesCount: 1 } },
      { new: true }
    );

    return res.json({
      success: true,
      isSaved: true,
      favoritesCount: refreshed?.favoritesCount ?? listing.favoritesCount + 1,
      message: 'Listing saved successfully',
    });
  } catch (error) {
    console.error('Toggle save listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating saved item',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/listings/:id
// @desc    Get listing details by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing || listing.status === 'deleted' || listing.moderationStatus !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    if (listing.status === 'active') {
      listing.viewsCount += 1;
      await listing.save();
    }

    res.json({
      success: true,
      listing: listingPayload(listing),
    });
  } catch (error) {
    console.error('Get listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading listing',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/listings
// @desc    Create new listing
// @access  Private
router.post('/', protect, emailVerified, uploadListingImages, async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      brand,
      size,
      color,
      condition,
      city,
      price,
      quantity,
      originalPrice,
      negotiable,
      campaignId,
      sellFasterEnabled,
      sellFasterPriorityLabel,
      sellFasterExpectedSaleDays,
      sellFasterBestContactTime,
      sellFasterAllowAutoPriceDrop,
      sellFasterAutoPriceDropPercent,
      sellFasterQuickTips,
    } = req.body;

    if (!req.user.canSell) {
      return res.status(403).json({
        success: false,
        message: 'Selling is disabled for this account',
      });
    }

    if (!title || !description || !category || !condition || !city || !price) {
      return res.status(400).json({
        success: false,
        message: 'title, description, category, condition, city and price are required',
      });
    }

    const parsedQuantity = Number(quantity ?? 1);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'quantity must be an integer greater than 0',
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one listing image is required',
      });
    }

    const images = req.files.map((file, index) => ({
      url: `/uploads/${file.filename}`,
      isCover: index === 0,
    }));

    const normalizedPrice = Number(price);
    const normalizedOriginalPrice = originalPrice ? Number(originalPrice) : null;

    const sellFasterEnabledFlag = String(sellFasterEnabled) === 'true';
    const sellFasterAllowAutoPriceDropFlag = String(sellFasterAllowAutoPriceDrop) === 'true';
    const sellFasterExpectedDays = sellFasterEnabledFlag && sellFasterExpectedSaleDays
      ? Number(sellFasterExpectedSaleDays)
      : null;
    const sellFasterDropPercent = sellFasterEnabledFlag && sellFasterAllowAutoPriceDropFlag && sellFasterAutoPriceDropPercent
      ? Number(sellFasterAutoPriceDropPercent)
      : null;

    if (sellFasterExpectedDays !== null && (!Number.isInteger(sellFasterExpectedDays) || sellFasterExpectedDays < 1 || sellFasterExpectedDays > 60)) {
      return res.status(400).json({
        success: false,
        message: 'sellFasterExpectedSaleDays must be between 1 and 60',
      });
    }

    if (sellFasterDropPercent !== null && (!Number.isInteger(sellFasterDropPercent) || sellFasterDropPercent < 1 || sellFasterDropPercent > 30)) {
      return res.status(400).json({
        success: false,
        message: 'sellFasterAutoPriceDropPercent must be between 1 and 30',
      });
    }

    const sellFasterPriority = ['standard', 'featured', 'urgent'].includes(String(sellFasterPriorityLabel || ''))
      ? String(sellFasterPriorityLabel)
      : 'standard';

    const sellFasterContactTime = ['anytime', 'morning', 'afternoon', 'evening'].includes(String(sellFasterBestContactTime || ''))
      ? String(sellFasterBestContactTime)
      : 'anytime';

    let campaignSnapshot = null;
    if (campaignId) {
      const campaign = await SaleCampaign.findById(campaignId);

      if (!campaign || !isCampaignLive(campaign)) {
        return res.status(400).json({
          success: false,
          message: 'Selected campaign is not active',
        });
      }

      const categoryFilters = Array.isArray(campaign.categoryFilters) ? campaign.categoryFilters : [];
      if (categoryFilters.length > 0 && !categoryFilters.includes(category)) {
        return res.status(400).json({
          success: false,
          message: 'Selected campaign does not allow this category',
        });
      }

      const discount = normalizedOriginalPrice && normalizedOriginalPrice > normalizedPrice
        ? Math.round((1 - normalizedPrice / normalizedOriginalPrice) * 100)
        : 0;
      if (discount < Number(campaign.minDiscount || 0)) {
        return res.status(400).json({
          success: false,
          message: `Selected campaign requires at least ${campaign.minDiscount || 0}% discount`,
        });
      }

      campaignSnapshot = {
        id: campaign._id,
        title: campaign.title,
        slug: campaign.slug,
      };
    }

    const listing = await Listing.create({
      seller: req.user._id,
      sellerSnapshot: {
        id: req.user._id,
        name: req.user.name,
        profilePhoto: req.user.profilePhoto,
        location: req.user.location || city,
      },
      campaignSnapshot,
      title,
      description,
      category,
      brand: brand || '',
      size: size || '',
      color: color || '',
      condition,
      city,
      price: normalizedPrice,
      availableQuantity: parsedQuantity,
      totalQuantity: parsedQuantity,
      originalPrice: normalizedOriginalPrice,
      negotiable: negotiable === undefined ? true : String(negotiable) === 'true',
      sellFaster: {
        enabled: sellFasterEnabledFlag,
        priorityLabel: sellFasterEnabledFlag ? sellFasterPriority : 'standard',
        expectedSaleDays: sellFasterEnabledFlag ? sellFasterExpectedDays : null,
        bestContactTime: sellFasterEnabledFlag ? sellFasterContactTime : 'anytime',
        allowAutoPriceDrop: sellFasterEnabledFlag ? sellFasterAllowAutoPriceDropFlag : false,
        autoPriceDropPercent: sellFasterEnabledFlag && sellFasterAllowAutoPriceDropFlag ? sellFasterDropPercent : null,
        quickTips: sellFasterEnabledFlag ? String(sellFasterQuickTips || '') : '',
      },
      images,
      status: 'active',
      moderationStatus: 'pending',
      moderationNote: '',
      reviewedBy: null,
      reviewedAt: null,
    });

    res.status(201).json({
      success: true,
      message: 'Listing submitted for admin review',
      listing: listingPayload(listing),
    });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating listing',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PUT /api/listings/:id
// @desc    Update listing details (without status)
// @access  Private
router.put('/:id', protect, emailVerified, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing || listing.status === 'deleted') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    if (listing.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can update only your own listings',
      });
    }

    if (listing.status === 'sold') {
      return res.status(400).json({
        success: false,
        message: 'Sold listings cannot be edited',
      });
    }

    if (listing.moderationStatus === 'approved') {
      listing.moderationStatus = 'pending';
      listing.moderationNote = '';
      listing.reviewedBy = null;
      listing.reviewedAt = null;
    }

    const fields = ['title', 'description', 'category', 'brand', 'size', 'color', 'condition', 'city', 'price', 'originalPrice', 'negotiable', 'availableQuantity'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'price' || field === 'originalPrice') {
          listing[field] = req.body[field] === null || req.body[field] === '' ? null : Number(req.body[field]);
        } else if (field === 'availableQuantity') {
          const qty = Number(req.body[field]);
          if (Number.isInteger(qty) && qty >= 0) {
            listing.availableQuantity = qty;
            if (qty > listing.totalQuantity) {
              listing.totalQuantity = qty;
            }
            if (qty === 0 && listing.status === 'active') {
              listing.status = 'sold';
            }
            if (qty > 0 && listing.status === 'sold') {
              listing.status = 'paused';
            }
          }
        } else if (field === 'negotiable') {
          listing[field] = String(req.body[field]) === 'true';
        } else {
          listing[field] = req.body[field];
        }
      }
    });

    if (req.body.sellFaster !== undefined) {
      const incoming = req.body.sellFaster || {};
      const enabled = String(incoming.enabled) === 'true' || incoming.enabled === true;
      const allowAutoPriceDrop = String(incoming.allowAutoPriceDrop) === 'true' || incoming.allowAutoPriceDrop === true;
      const expectedSaleDaysRaw = incoming.expectedSaleDays === '' || incoming.expectedSaleDays === null || incoming.expectedSaleDays === undefined
        ? null
        : Number(incoming.expectedSaleDays);
      const autoDropPercentRaw = incoming.autoPriceDropPercent === '' || incoming.autoPriceDropPercent === null || incoming.autoPriceDropPercent === undefined
        ? null
        : Number(incoming.autoPriceDropPercent);

      if (expectedSaleDaysRaw !== null && (!Number.isInteger(expectedSaleDaysRaw) || expectedSaleDaysRaw < 1 || expectedSaleDaysRaw > 60)) {
        return res.status(400).json({
          success: false,
          message: 'sellFaster.expectedSaleDays must be between 1 and 60',
        });
      }

      if (autoDropPercentRaw !== null && (!Number.isInteger(autoDropPercentRaw) || autoDropPercentRaw < 1 || autoDropPercentRaw > 30)) {
        return res.status(400).json({
          success: false,
          message: 'sellFaster.autoPriceDropPercent must be between 1 and 30',
        });
      }

      const priorityLabel = ['standard', 'featured', 'urgent'].includes(String(incoming.priorityLabel || ''))
        ? String(incoming.priorityLabel)
        : 'standard';
      const bestContactTime = ['anytime', 'morning', 'afternoon', 'evening'].includes(String(incoming.bestContactTime || ''))
        ? String(incoming.bestContactTime)
        : 'anytime';

      listing.sellFaster = {
        enabled,
        priorityLabel: enabled ? priorityLabel : 'standard',
        expectedSaleDays: enabled ? expectedSaleDaysRaw : null,
        bestContactTime: enabled ? bestContactTime : 'anytime',
        allowAutoPriceDrop: enabled ? allowAutoPriceDrop : false,
        autoPriceDropPercent: enabled && allowAutoPriceDrop ? autoDropPercentRaw : null,
        quickTips: enabled ? String(incoming.quickTips || '') : '',
      };
    }

    await listing.save();

    res.json({
      success: true,
      message: 'Listing updated successfully',
      listing: listingPayload(listing),
    });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating listing',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   PATCH /api/listings/:id/status
// @desc    Update listing status
// @access  Private
router.patch('/:id/status', protect, emailVerified, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['active', 'paused', 'sold'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Allowed values are active, paused, sold',
      });
    }

    const listing = await Listing.findById(req.params.id);

    if (!listing || listing.status === 'deleted') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    if (listing.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can update only your own listings',
      });
    }

    if (status === 'active' && listing.moderationStatus !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Listing must be approved by admin before activation',
      });
    }

    listing.status = status;
    await listing.save();

    res.json({
      success: true,
      message: 'Listing status updated successfully',
      listing: listingPayload(listing),
    });
  } catch (error) {
    console.error('Update listing status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating listing status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   DELETE /api/listings/:id
// @desc    Soft-delete listing
// @access  Private
router.delete('/:id', protect, emailVerified, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing || listing.status === 'deleted') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    if (listing.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can delete only your own listings',
      });
    }

    listing.status = 'deleted';
    await listing.save();

    res.json({
      success: true,
      message: 'Listing deleted successfully',
    });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting listing',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;