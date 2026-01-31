const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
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
  questions: [{
    question: {
      type: String,
      required: true,
      trim: true
    },
    options: [{
      type: String,
      required: true,
      trim: true
    }],
    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
      max: 3
    }
  }],
  timeLimit: {
    type: Number, // in seconds
    default: 600 // 10 minutes
  },
  passingScore: {
    type: Number,
    default: 60, // percentage
    min: 0,
    max: 100
  },
  points: {
    type: Number,
    default: 10,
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
  // Statistics
  totalAttempts: {
    type: Number,
    default: 0
  },
  averageScore: {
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

// Update statistics after quiz attempt
quizSchema.methods.updateStats = async function() {
  try {
    const Task = mongoose.model('Task');
    const completedTasks = await Task.find({
      type: 'quiz',
      'data.quizId': this._id,
      status: 'completed'
    });

    this.totalAttempts = completedTasks.length;

    if (this.totalAttempts > 0) {
      const totalScore = completedTasks.reduce((sum, task) => sum + task.data.score, 0);
      this.averageScore = totalScore / this.totalAttempts;
      this.completionRate = (this.totalAttempts / this.totalAttempts) * 100; // All attempts are completions
    }

    await this.save();
  } catch (error) {
    console.error('Update quiz stats error:', error);
  }
};

module.exports = mongoose.model('Quiz', quizSchema);
