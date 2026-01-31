const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Video = require('../models/Video');
const Ad = require('../models/Ad');
const Withdrawal = require('../models/Withdrawal');
const Task = require('../models/Task');

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get user details
// @route   GET /api/admin/users/:id
// @access  Private/Admin
const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's task statistics
    const taskStats = await Task.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalPoints: { $sum: '$points' }
        }
      }
    ]);

    // Get user's withdrawal statistics
    const withdrawalStats = await Withdrawal.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        user,
        statistics: {
          tasks: taskStats,
          withdrawals: withdrawalStats
        }
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update user
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
  try {
    const { role, isActive, balance, points } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update allowed fields
    if (role !== undefined) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;
    if (balance !== undefined) user.balance = balance;
    if (points !== undefined) user.points = points;

    await user.save();

    res.json({
      success: true,
      message: 'User updated successfully',
      data: { user: user.toObject({ virtuals: false }) }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Soft delete by deactivating
    user.isActive = false;
    await user.save();

    res.json({
      success: true,
      message: 'User deactivated successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardStats = async (req, res) => {
  try {
    // User statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const adminUsers = await User.countDocuments({ role: 'admin' });

    // Task statistics
    const totalTasks = await Task.countDocuments();
    const completedTasks = await Task.countDocuments({ status: 'completed' });
    const totalPointsAwarded = await Task.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$points' } } }
    ]);

    // Withdrawal statistics
    const totalWithdrawals = await Withdrawal.countDocuments();
    const pendingWithdrawals = await Withdrawal.countDocuments({ status: 'pending' });
    const completedWithdrawals = await Withdrawal.countDocuments({ status: 'completed' });
    const totalWithdrawn = await Withdrawal.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // Content statistics
    const totalQuizzes = await Quiz.countDocuments();
    const activeQuizzes = await Quiz.countDocuments({ isActive: true });
    const totalVideos = await Video.countDocuments();
    const activeVideos = await Video.countDocuments({ isActive: true });

    // Recent activities
    const recentTasks = await Task.find()
      .populate('user', 'username')
      .sort({ createdAt: -1 })
      .limit(10);

    const recentWithdrawals = await Withdrawal.find()
      .populate('user', 'username')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          admins: adminUsers
        },
        tasks: {
          total: totalTasks,
          completed: completedTasks,
          completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
          totalPointsAwarded: totalPointsAwarded[0]?.total || 0
        },
        withdrawals: {
          total: totalWithdrawals,
          pending: pendingWithdrawals,
          completed: completedWithdrawals,
          totalAmount: totalWithdrawn[0]?.total || 0
        },
        content: {
          quizzes: { total: totalQuizzes, active: activeQuizzes },
          videos: { total: totalVideos, active: activeVideos }
        },
        recentActivity: {
          tasks: recentTasks,
          withdrawals: recentWithdrawals
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Set conversion rate
// @route   PUT /api/admin/settings/conversion-rate
// @access  Private/Admin
const setConversionRate = async (req, res) => {
  try {
    const { rate } = req.body;

    if (!rate || rate <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid conversion rate is required'
      });
    }

    // In a real application, you'd store this in a settings collection
    // For now, we'll just validate and return success
    process.env.POINTS_TO_PKR_RATE = rate.toString();

    res.json({
      success: true,
      message: 'Conversion rate updated successfully',
      data: { rate }
    });
  } catch (error) {
    console.error('Set conversion rate error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update conversion rate',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get system settings
// @route   GET /api/admin/settings
// @access  Private/Admin
const getSettings = async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        conversionRate: parseFloat(process.env.POINTS_TO_PKR_RATE) || 0.1,
        minWithdrawalAmount: parseFloat(process.env.MIN_WITHDRAWAL_AMOUNT) || 50,
        jwtExpire: process.env.JWT_EXPIRE || '7d',
        rateLimits: {
          auth: process.env.RATE_LIMIT_AUTH || 5,
          api: process.env.RATE_LIMIT_API || 100
        }
      }
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get settings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getDashboardStats,
  setConversionRate,
  getSettings
};
