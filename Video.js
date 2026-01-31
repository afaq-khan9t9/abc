const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  videoUrl: {
    type: String,
    required: true,
    trim: true
  },
  thumbnailUrl: {
    type: String,
    trim: true
  },
  duration: {
    type: Number, // in seconds
    required: true,
    min: 1
  },
  points: {
    type: Number,
    default: 5,
    min: 1
  },
  category: {
    type: String,
    trim: true,
    default: 'General'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  views: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    watchedAt: {
      type: Date,
      default: Date.now
    },
    completed: {
      type: Boolean,
      default: false
    },
    watchTime: {
      type: Number, // in seconds watched
      default: 0
    },
    ipAddress: String
  }],
  totalViews: {
    type: Number,
    default: 0
  },
  completionRate: {
    type: Number, // percentage
    default: 0
  }
}, {
  timestamps: true
});

// Check if user has already watched the video
videoSchema.methods.hasUserWatched = function(userId) {
  return this.views.some(view => view.user.toString() === userId.toString() && view.completed);
};

// Add or update view for user
videoSchema.methods.addView = function(userId, watchTime, completed, ipAddress) {
  const existingView = this.views.find(view => view.user.toString() === userId.toString());

  if (existingView) {
    existingView.watchTime = Math.max(existingView.watchTime, watchTime);
    existingView.completed = existingView.completed || completed;
    existingView.watchedAt = new Date();
  } else {
    this.views.push({
      user: userId,
      watchTime,
      completed,
      ipAddress
    });
  }

  // Update statistics
  this.totalViews = this.views.length;
  const completedViews = this.views.filter(view => view.completed).length;
  this.completionRate = this.totalViews > 0 ? (completedViews / this.totalViews) * 100 : 0;

  return this.save();
};

// Get user's watch progress
videoSchema.methods.getUserProgress = function(userId) {
  const view = this.views.find(view => view.user.toString() === userId.toString());
  return view ? {
    watchTime: view.watchTime,
    completed: view.completed,
    progress: (view.watchTime / this.duration) * 100
  } : null;
};

module.exports = mongoose.model('Video', videoSchema);
