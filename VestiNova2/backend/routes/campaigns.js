import express from 'express';
import SaleCampaign from '../models/SaleCampaign.js';
import { uploadCampaignBanner } from '../middleware/upload.js';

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

router.get('/active', async (req, res) => {
  try {
    const campaigns = await SaleCampaign.find({ status: 'active' })
      .sort({ sortOrder: 1, createdAt: -1 });

    res.json({
      success: true,
      campaigns: campaigns.filter(isCampaignLive).map(campaignPayload),
    });
  } catch (error) {
    console.error('Get active campaigns error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading campaigns',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const campaign = await SaleCampaign.findOne({ slug: req.params.slug });

    if (!campaign || !isCampaignLive(campaign)) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found',
      });
    }

    res.json({
      success: true,
      campaign: campaignPayload(campaign),
    });
  } catch (error) {
    console.error('Get campaign error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading campaign',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

router.post('/', uploadCampaignBanner, async (req, res) => {
  try {
    const { title, slug = '', subtitle, description = '', backgroundGradient = 'from-pink-500 via-purple-500 to-indigo-500', buttonLabel = 'Shop Now', categoryFilters = '', minDiscount = 0, status = 'draft', startDate = '', endDate = '', sortOrder = 0 } = req.body;

    if (!title || !subtitle) {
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

    const normalizedSlug = String(slug || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `campaign-${Date.now()}`;

    const existing = await SaleCampaign.findOne({ slug: normalizedSlug });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A campaign with this slug already exists',
      });
    }

    const campaign = new SaleCampaign({
      title: String(title).trim(),
      slug: normalizedSlug,
      subtitle: String(subtitle).trim(),
      description: String(description).trim(),
      bannerImage: `/uploads/${req.file.filename}`,
      backgroundGradient: String(backgroundGradient).trim(),
      buttonLabel: String(buttonLabel).trim(),
      categoryFilters: String(categoryFilters)
        .split(',')
        .map((category) => category.trim())
        .filter(Boolean),
      minDiscount: Number(minDiscount || 0),
      status: String(status).trim(),
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      sortOrder: Number(sortOrder || 0),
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

router.patch('/:id', uploadCampaignBanner, async (req, res) => {
  try {
    const campaign = await SaleCampaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found',
      });
    }

    const {
      title,
      slug = '',
      subtitle,
      description,
      backgroundGradient,
      buttonLabel,
      categoryFilters,
      minDiscount,
      status,
      startDate,
      endDate,
      sortOrder,
    } = req.body;

    if (title !== undefined) campaign.title = String(title).trim();
    if (subtitle !== undefined) campaign.subtitle = String(subtitle).trim();
    if (description !== undefined) campaign.description = String(description).trim();
    if (backgroundGradient !== undefined) campaign.backgroundGradient = String(backgroundGradient).trim();
    if (buttonLabel !== undefined) campaign.buttonLabel = String(buttonLabel).trim();
    if (categoryFilters !== undefined) {
      campaign.categoryFilters = String(categoryFilters)
        .split(',')
        .map((category) => category.trim())
        .filter(Boolean);
    }
    if (minDiscount !== undefined) campaign.minDiscount = Number(minDiscount || 0);
    if (status !== undefined) campaign.status = String(status).trim();
    if (startDate !== undefined) campaign.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) campaign.endDate = endDate ? new Date(endDate) : null;
    if (sortOrder !== undefined) campaign.sortOrder = Number(sortOrder || 0);
    if (req.file) campaign.bannerImage = `/uploads/${req.file.filename}`;

    if (slug !== undefined && String(slug).trim()) {
      const nextSlug = String(slug || campaign.title)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || `campaign-${Date.now()}`;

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

router.delete('/:id', async (req, res) => {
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