const mongoose = require('mongoose');

const adSchema = new mongoose.Schema({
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
  adNetwork: {
    type: String,
    enum: ['admob', 'unity', 'applovin', 'custom'],
    default: 'custom'
  },
  adUnitId: {
    type: String,
    trim: true
  },
  adType: {
    type: String,
    enum: ['interstitial', 'rewarded', 'banner'],
    default: 'rewarded'
  },
  points: {
    type: Number,
    default: 5,
    min: 1
  },
  duration: {
    type: Number, // in seconds for rewarded ads
    default: 30,
    min: 5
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
  // Statistics
  totalImpressions: {
    type: Number,
    default: 0
  },
  totalClicks: {
    type: Number,
    default: 0
  },
  totalCompletions: {
    type: Number,
    default: 0
  },
  completionRate: {
    type: Number, // percentage
    default: 0
  },
  // Ad content (for custom ads)
  adContent: {
    imageUrl: String,
    videoUrl: String,
    clickUrl: String,
    textContent: String
  },
  // Targeting options
  targetCountries: [{
    type: String,
    trim: true
  }],
  targetAgeGroups: [{
    min: Number,
    max: Number
  }],
  // Scheduling
  scheduleStart: Date,
  scheduleEnd: Date,
  dailyCap: {
    type: Number,
    default: 0 // 0 = unlimited
  },
  userCap: {
    type: Number,
    default: 1 // ads per user per day
  }
}, {
  timestamps: true
});

// Index for performance
adSchema.index({ isActive: 1, createdAt: -1 });
adSchema.index({ adNetwork: 1 });

// Update statistics
adSchema.methods.updateStats = async function(impression = false, click = false, completion = false) {
  if (impression) this.totalImpressions++;
  if (click) this.totalClicks++;
  if (completion) this.totalCompletions++;

  // Calculate completion rate
  if (this.totalImpressions > 0) {
    this.completionRate = (this.totalCompletions / this.totalImpressions) * 100;
  }

  return this.save();
};

// Check if ad is available for user
adSchema.methods.isAvailableForUser = function(userId, userCountry = null, userAge = null) {
  // Check if ad is active
  if (!this.isActive) return false;

  // Check scheduling
  const now = new Date();
  if (this.scheduleStart && now < this.scheduleStart) return false;
  if (this.scheduleEnd && now > this.scheduleEnd) return false;

  // Check targeting
  if (this.targetCountries.length > 0 && userCountry && !this.targetCountries.includes(userCountry)) {
    return false;
  }

  if (this.targetAgeGroups.length > 0 && userAge) {
    const ageMatch = this.targetAgeGroups.some(group => userAge >= group.min && userAge <= group.max);
    if (!ageMatch) return false;
  }

  return true;
};

// Get user's daily ad count
adSchema.statics.getUserDailyCount = async function(userId, adId) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const Task = mongoose.model('Task');
  const count = await Task.countDocuments({
    user: userId,
    type: 'ad',
    'data.adId': adId,
    createdAt: { $gte: startOfDay }
  });

  return count;
};

module.exports = mongoose.model('Ad', adSchema);
