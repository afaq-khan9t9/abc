const Quiz = require('../models/Quiz');
const Task = require('../models/Task');
const User = require('../models/User');

// @desc    Get all active quizzes
// @route   GET /api/quizzes
// @access  Private
const getQuizzes = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const quizzes = await Quiz.find({ isActive: true })
      .select('-questions.correctAnswer') // Don't send correct answers
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'username');

    const total = await Quiz.countDocuments({ isActive: true });

    res.json({
      success: true,
      data: {
        quizzes,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get quizzes',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single quiz
// @route   GET /api/quizzes/:id
// @access  Private
const getQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz || !quiz.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if user has already completed this quiz
    const existingTask = await Task.findOne({
      user: req.user._id,
      type: 'quiz',
      'data.quizId': quiz._id,
      status: 'completed'
    });

    if (existingTask) {
      return res.status(400).json({
        success: false,
        message: 'You have already completed this quiz'
      });
    }

    // Don't send correct answers to client
    const quizData = quiz.toObject();
    quizData.questions = quizData.questions.map(q => ({
      ...q,
      correctAnswer: undefined
    }));

    res.json({
      success: true,
      data: { quiz: quizData }
    });
  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get quiz',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Submit quiz answers
// @route   POST /api/quizzes/:id/submit
// @access  Private
const submitQuiz = async (req, res) => {
  try {
    const { answers } = req.body;
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz || !quiz.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if user has already completed this quiz
    const existingTask = await Task.findOne({
      user: req.user._id,
      type: 'quiz',
      'data.quizId': quiz._id,
      status: 'completed'
    });

    if (existingTask) {
      return res.status(400).json({
        success: false,
        message: 'You have already completed this quiz'
      });
    }

    // Validate answers
    if (!answers || !Array.isArray(answers) || answers.length !== quiz.questions.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid answers format'
      });
    }

    // Calculate score
    let correctAnswers = 0;
    const results = quiz.questions.map((question, index) => {
      const userAnswer = answers[index];
      const isCorrect = userAnswer === question.correctAnswer;
      if (isCorrect) correctAnswers++;
      return {
        questionIndex: index,
        userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect
      };
    });

    const score = (correctAnswers / quiz.questions.length) * 100;
    const passed = score >= (quiz.passingScore || 60);

    // Create task record
    const task = new Task({
      user: req.user._id,
      type: 'quiz',
      status: passed ? 'completed' : 'failed',
      points: passed ? quiz.points : 0,
      data: {
        quizId: quiz._id,
        quizTitle: quiz.title,
        score,
        correctAnswers,
        totalQuestions: quiz.questions.length,
        answers: results
      },
      ipAddress: req.ip
    });

    await task.save();

    // Update quiz statistics
    await quiz.updateStats();

    // Award points if passed
    if (passed) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { points: quiz.points }
      });
    }

    res.json({
      success: true,
      message: passed ? 'Quiz completed successfully!' : 'Quiz failed. Try again!',
      data: {
        score,
        correctAnswers,
        totalQuestions: quiz.questions.length,
        passed,
        pointsAwarded: passed ? quiz.points : 0,
        results
      }
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit quiz',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create new quiz (Admin only)
// @route   POST /api/quizzes
// @access  Private/Admin
const createQuiz = async (req, res) => {
  try {
    const quizData = {
      ...req.body,
      createdBy: req.user._id
    };

    const quiz = new Quiz(quizData);
    await quiz.save();

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      data: { quiz }
    });
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create quiz',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update quiz (Admin only)
// @route   PUT /api/quizzes/:id
// @access  Private/Admin
const updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        quiz[key] = req.body[key];
      }
    });

    await quiz.save();

    res.json({
      success: true,
      message: 'Quiz updated successfully',
      data: { quiz }
    });
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update quiz',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete quiz (Admin only)
// @route   DELETE /api/quizzes/:id
// @access  Private/Admin
const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Soft delete by deactivating
    quiz.isActive = false;
    await quiz.save();

    res.json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete quiz',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get quiz statistics (Admin only)
// @route   GET /api/quizzes/:id/stats
// @access  Private/Admin
const getQuizStats = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Get completion statistics
    const completedTasks = await Task.find({
      type: 'quiz',
      'data.quizId': quiz._id,
      status: 'completed'
    }).populate('user', 'username');

    const stats = {
      quiz: {
        id: quiz._id,
        title: quiz.title,
        totalAttempts: quiz.totalAttempts,
        averageScore: quiz.averageScore,
        completionRate: quiz.completionRate
      },
      completions: completedTasks.map(task => ({
        user: task.user.username,
        score: task.data.score,
        completedAt: task.completedAt,
        points: task.points
      }))
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get quiz stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get quiz statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getQuizzes,
  getQuiz,
  submitQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getQuizStats
};
