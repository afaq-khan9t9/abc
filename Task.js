const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['quiz', 'video', 'ad'],
    required: true
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'failed'],
    default: 'in_progress'
  },
  points: {
    type: Number,
    default: 0,
    min: 0
  },
  data: {
    // Quiz specific data
    quizId: mongoose.Schema.Types.ObjectId,
    quizTitle: String,
    score: Number, // percentage
    correctAnswers: Number,
    totalQuestions: Number,
    answers: [{
      questionIndex: Number,
      userAnswer: Number,
      correctAnswer: Number,
      isCorrect: Boolean
    }],

    // Video specific data
    videoId: mongoose.Schema.Types.ObjectId,
    videoTitle: String,
    watchTime: Number, // in seconds
    duration: Number, // in seconds

    // Ad specific data
    adId: mongoose.Schema.Types.ObjectId,
    adTitle: String,
    impressions: Number,
    clicks: Number
  },
  ipAddress: {
    type: String,
    required: true
  },
  userAgent: String,
  completedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for performance
taskSchema.index({ user: 1, type: 1 });
taskSchema.index({ 'data.quizId': 1 });
taskSchema.index({ 'data.videoId': 1 });
taskSchema.index({ ipAddress: 1, createdAt: -1 });

// Pre-save middleware
taskSchema.pre('save', function(next) {
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
  }
  next();
});

// Static method to get user's task statistics
taskSchema.statics.getUserStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { user: mongoose.Types.ObjectId(userId), status: 'completed' } },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        totalPoints: { $sum: '$points' },
        averageScore: { $avg: '$data.score' }
      }
    }
  ]);

  return stats.reduce((acc, stat) => {
    acc[stat._id] = {
      count: stat.count,
      totalPoints: stat.totalPoints,
      averageScore: stat.averageScore
    };
    return acc;
  }, {});
};

// Static method to check for duplicate tasks (fraud prevention)
taskSchema.statics.checkDuplicateTask = async function(userId, taskType, taskId, ipAddress, timeWindow = 3600000) {
  const recentTask = await this.findOne({
    user: userId,
    type: taskType,
    [`data.${taskType}Id`]: taskId,
    ipAddress: ipAddress,
    createdAt: { $gte: new Date(Date.now() - timeWindow) }
  });

  return !!recentTask;
};

// Method to complete task
taskSchema.methods.complete = async function(pointsAwarded = 0) {
  this.status = 'completed';
  this.points = pointsAwarded;
  this.completedAt = new Date();

  return this.save();
};

// Method to fail task
taskSchema.methods.fail = function() {
  this.status = 'failed';
  this.completedAt = new Date();

  return this.save();
};

module.exports = mongoose.model('Task', taskSchema);
