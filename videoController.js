const Video = require('../models/Video');
const Task = require('../models/Task');
const User = require('../models/User');

// @desc    Get all active videos
// @route   GET /api/videos
// @access  Private
const getVideos = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const videos = await Video.find({ isActive: true })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'username');

    const total = await Video.countDocuments({ isActive: true });

    res.json({
      success: true,
      data: {
        videos,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get videos error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get videos',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single video
// @route   GET /api/videos/:id
// @access  Private
const getVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video || !video.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    res.json({
      success: true,
      data: { video }
    });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get video',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Start watching video
// @route   POST /api/videos/:id/watch
// @access  Private
const startWatching = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video || !video.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check if user has already watched this video
    if (video.hasUserWatched(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You have already watched this video'
      });
    }

    // Check for recent attempts from same IP (anti-fraud)
    const recentTask = await Task.findOne({
      type: 'video',
      'data.videoId': video._id,
      ipAddress: req.ip,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    });

    if (recentTask) {
      return res.status(429).json({
        success: false,
        message: 'Too many attempts from this IP. Please try again later.'
      });
    }

    res.json({
      success: true,
      message: 'Video watching started',
      data: {
        videoId: video._id,
        duration: video.duration,
        points: video.points
      }
    });
  } catch (error) {
    console.error('Start watching error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start watching video',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update watch progress
// @route   PUT /api/videos/:id/progress
// @access  Private
const updateProgress = async (req, res) => {
  try {
    const { watchTime } = req.body;
    const video = await Video.findById(req.params.id);

    if (!video || !video.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Validate watch time
    if (watchTime < 0 || watchTime > video.duration) {
      return res.status(400).json({
        success: false,
        message: 'Invalid watch time'
      });
    }

    // Update progress (but don't mark as completed yet)
    await video.addView(req.user._id, watchTime, false, req.ip);

    res.json({
      success: true,
      message: 'Progress updated',
      data: {
        watchTime,
        progress: (watchTime / video.duration) * 100
      }
    });
  } catch (error) {
    console.error('Update progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update progress',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Complete video watching
// @route   POST /api/videos/:id/complete
// @access  Private
const completeVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video || !video.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check if user has already completed this video
    if (video.hasUserWatched(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You have already completed this video'
      });
    }

    // Get user's current progress
    const progress = video.getUserProgress(req.user._id);
    if (!progress || progress.watchTime < video.duration * 0.9) { // Must watch at least 90%
      return res.status(400).json({
        success: false,
        message: 'You must watch at least 90% of the video to earn points'
      });
    }

    // Mark as completed and award points
    await video.addView(req.user._id, video.duration, true, req.ip);

    // Create task record
    const task = new Task({
      user: req.user._id,
      type: 'video',
      status: 'completed',
      points: video.points,
      data: {
        videoId: video._id,
        videoTitle: video.title,
        watchTime: video.duration,
        duration: video.duration
      },
      ipAddress: req.ip
    });

    await task.save();

    // Award points to user
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { points: video.points }
    });

    res.json({
      success: true,
      message: 'Video completed successfully!',
      data: {
        pointsAwarded: video.points,
        videoTitle: video.title
      }
    });
  } catch (error) {
    console.error('Complete video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete video',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create new video (Admin only)
// @route   POST /api/videos
// @access  Private/Admin
const createVideo = async (req, res) => {
  try {
    const videoData = {
      ...req.body,
      createdBy: req.user._id
    };

    const video = new Video(videoData);
    await video.save();

    res.status(201).json({
      success: true,
      message: 'Video created successfully',
      data: { video }
    });
  } catch (error) {
    console.error('Create video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create video',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update video (Admin only)
// @route   PUT /api/videos/:id
// @access  Private/Admin
const updateVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        video[key] = req.body[key];
      }
    });

    await video.save();

    res.json({
      success: true,
      message: 'Video updated successfully',
      data: { video }
    });
  } catch (error) {
    console.error('Update video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update video',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete video (Admin only)
// @route   DELETE /api/videos/:id
// @access  Private/Admin
const deleteVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Soft delete by deactivating
    video.isActive = false;
    await video.save();

    res.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('Delete video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete video',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get video statistics (Admin only)
// @route   GET /api/videos/:id/stats
// @access  Private/Admin
const getVideoStats = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Get completion statistics
    const completedTasks = await Task.find({
      type: 'video',
      'data.videoId': video._id,
      status: 'completed'
    }).populate('user', 'username');

    const stats = {
      video: {
        id: video._id,
        title: video.title,
        totalViews: video.totalViews,
        completionRate: video.completionRate,
        points: video.points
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
    console.error('Get video stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get video statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getVideos,
  getVideo,
  startWatching,
  updateProgress,
  completeVideo,
  createVideo,
  updateVideo,
  deleteVideo,
  getVideoStats
};
