const Ad = require('../models/Ad');
const Task = require('../models/Task');
const User = require('../models/User');

// @desc    Get all active ads
// @route   GET /api/ads
// @access  Private
const getAds = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get user info for targeting
    const user = await User.findById(req.user._id).select('profile');

    const ads = await Ad.find({ isActive: true })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'username');

    // Filter ads based on targeting
    const availableAds = ads.filter(ad => ad.isAvailableForUser(
      req.user._id,
      req.headers['cf-ipcountry'] || req.headers['x-country'], // Cloudflare or custom header
      user.profile?.age
    ));

    const total = await Ad.countDocuments({ isActive: true });

    res.json({
      success: true,
      data: {
        ads: availableAds,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get ads error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get ads',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single ad
// @route   GET /api/ads/:id
// @access  Private
const getAd = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad || !ad.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Ad not found'
      });
    }

    // Check if ad is available for user
    const user = await User.findById(req.user._id).select('profile');
    if (!ad.isAvailableForUser(
      req.user._id,
      req.headers['cf-ipcountry'] || req.headers['x-country'],
      user.profile?.age
    )) {
      return res.status(403).json({
        success: false,
        message: 'Ad not available for your region/age group'
      });
    }

    res.json({
      success: true,
      data: { ad }
    });
  } catch (error) {
    console.error('Get ad error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get ad',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Start viewing ad (impression)
// @route   POST /api/ads/:id/impression
// @access  Private
const recordImpression = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad || !ad.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Ad not found'
      });
    }

    // Check daily cap for user
    const userDailyCount = await Ad.getUserDailyCount(req.user._id, ad._id);
    if (ad.userCap > 0 && userDailyCount >= ad.userCap) {
      return res.status(429).json({
        success: false,
        message: 'Daily ad limit reached for this ad'
      });
    }

    // Record impression
    await ad.updateStats(true, false, false);

    res.json({
      success: true,
      message: 'Impression recorded',
      data: {
        adId: ad._id,
        points: ad.points,
        duration: ad.duration
      }
    });
  } catch (error) {
    console.error('Record impression error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record impression',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Record ad click
// @route   POST /api/ads/:id/click
// @access  Private
const recordClick = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad || !ad.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Ad not found'
      });
    }

    // Record click
    await ad.updateStats(false, true, false);

    res.json({
      success: true,
      message: 'Click recorded'
    });
  } catch (error) {
    console.error('Record click error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record click',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Complete ad viewing
// @route   POST /api/ads/:id/complete
// @access  Private
const completeAd = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad || !ad.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Ad not found'
      });
    }

    // Check if user has already completed this ad today
    const existingTask = await Task.findOne({
      user: req.user._id,
      type: 'ad',
      'data.adId': ad._id,
      status: 'completed',
      createdAt: {
        $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      }
    });

    if (existingTask) {
      return res.status(400).json({
        success: false,
        message: 'You have already completed this ad today'
      });
    }

    // Record completion
    await ad.updateStats(false, false, true);

    // Create task record
    const task = new Task({
      user: req.user._id,
      type: 'ad',
      status: 'completed',
      points: ad.points,
      data: {
        adId: ad._id,
        adTitle: ad.title,
        adNetwork: ad.adNetwork,
        adType: ad.adType,
        impressions: 1,
        clicks: 0,
        duration: ad.duration
      },
      ipAddress: req.ip
    });

    await task.save();

    // Award points to user
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { points: ad.points }
    });

    res.json({
      success: true,
      message: 'Ad completed successfully!',
      data: {
        pointsAwarded: ad.points,
        adTitle: ad.title
      }
    });
  } catch (error) {
    console.error('Complete ad error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete ad',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create new ad (Admin only)
// @route   POST /api/ads
// @access  Private/Admin
const createAd = async (req, res) => {
  try {
    const adData = {
      ...req.body,
      createdBy: req.user._id
    };

    const ad = new Ad(adData);
    await ad.save();

    res.status(201).json({
      success: true,
      message: 'Ad created successfully',
      data: { ad }
    });
  } catch (error) {
    console.error('Create ad error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create ad',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update ad (Admin only)
// @route   PUT /api/ads/:id
// @access  Private/Admin
const updateAd = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({
        success: false,
        message: 'Ad not found'
      });
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        ad[key] = req.body[key];
      }
    });

    await ad.save();

    res.json({
      success: true,
      message: 'Ad updated successfully',
      data: { ad }
    });
  } catch (error) {
    console.error('Update ad error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update ad',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete ad (Admin only)
// @route   DELETE /api/ads/:id
// @access  Private/Admin
const deleteAd = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({
        success: false,
        message: 'Ad not found'
      });
    }

    // Soft delete by deactivating
    ad.isActive = false;
    await ad.save();

    res.json({
      success: true,
      message: 'Ad deleted successfully'
    });
  } catch (error) {
    console.error('Delete ad error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete ad',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get ad statistics (Admin only)
// @route   GET /api/ads/:id/stats
// @access  Private/Admin
const getAdStats = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({
        success: false,
        message: 'Ad not found'
      });
    }

    // Get completion statistics
    const completedTasks = await Task.find({
      type: 'ad',
      'data.adId': ad._id,
      status: 'completed'
    }).populate('user', 'username');

    const stats = {
      ad: {
        id: ad._id,
        title: ad.title,
        totalImpressions: ad.totalImpressions,
        totalClicks: ad.totalClicks,
        totalCompletions: ad.totalCompletions,
        completionRate: ad.completionRate,
        points: ad.points
      },
      completions: completedTasks.map(task => ({
        user: task.user.username,
        completedAt: task.completedAt,
        points: task.points
      }))
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get ad stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get ad statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getAds,
  getAd,
  recordImpression,
  recordClick,
  completeAd,
  createAd,
  updateAd,
  deleteAd,
  getAdStats
};
