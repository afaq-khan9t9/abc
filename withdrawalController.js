const Withdrawal = require('../models/Withdrawal');
const User = require('../models/User');

// @desc    Get user's withdrawal history
// @route   GET /api/withdrawals
// @access  Private
const getUserWithdrawals = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const withdrawals = await Withdrawal.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('processedBy', 'username');

    const total = await Withdrawal.countDocuments({ user: req.user._id });

    res.json({
      success: true,
      data: {
        withdrawals,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get user withdrawals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get withdrawal history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create withdrawal request
// @route   POST /api/withdrawals
// @access  Private
const createWithdrawal = async (req, res) => {
  try {
    const { amount, method, easypaisaNumber, accountHolderName } = req.body;

    // Get user and check balance
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check minimum withdrawal amount
    const minWithdrawal = parseFloat(process.env.MIN_WITHDRAWAL_AMOUNT) || 50;
    if (amount < minWithdrawal) {
      return res.status(400).json({
        success: false,
        message: `Minimum withdrawal amount is ${minWithdrawal} PKR`
      });
    }

    // Check if user has sufficient balance
    if (user.balance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance'
      });
    }

    // Check for pending withdrawals
    const pendingWithdrawal = await Withdrawal.findOne({
      user: req.user._id,
      status: 'pending'
    });

    if (pendingWithdrawal) {
      return res.status(400).json({
        success: false,
        message: 'You have a pending withdrawal request. Please wait for it to be processed.'
      });
    }

    // Get current conversion rate
    const conversionRate = parseFloat(process.env.POINTS_TO_PKR_RATE) || 0.1;
    const pointsRequired = Math.ceil(amount / conversionRate);

    // Check if user has enough points
    if (user.points < pointsRequired) {
      return res.status(400).json({
        success: false,
        message: `You need ${pointsRequired} points for this withdrawal`
      });
    }

    // Calculate fee (if any)
    const fee = 0; // No fee for now
    const netAmount = amount - fee;

    // Create withdrawal request
    const withdrawal = new Withdrawal({
      user: req.user._id,
      amount,
      method,
      easypaisaNumber,
      accountHolderName,
      netAmount,
      pointsConverted: pointsRequired,
      conversionRate,
      fee,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    await withdrawal.save();

    // Deduct points from user (but don't deduct balance yet - wait for approval)
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { points: -pointsRequired }
    });

    res.status(201).json({
      success: true,
      message: 'Withdrawal request submitted successfully',
      data: { withdrawal }
    });
  } catch (error) {
    console.error('Create withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create withdrawal request',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get withdrawal details
// @route   GET /api/withdrawals/:id
// @access  Private
const getWithdrawal = async (req, res) => {
  try {
    const withdrawal = await Withdrawal.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate('processedBy', 'username');

    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal not found'
      });
    }

    res.json({
      success: true,
      data: { withdrawal }
    });
  } catch (error) {
    console.error('Get withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get withdrawal details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all withdrawals (Admin only)
// @route   GET /api/admin/withdrawals
// @access  Private/Admin
const getAllWithdrawals = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.method) {
      filter.method = req.query.method;
    }

    const withdrawals = await Withdrawal.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'username email profile')
      .populate('processedBy', 'username');

    const total = await Withdrawal.countDocuments(filter);

    res.json({
      success: true,
      data: {
        withdrawals,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get all withdrawals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get withdrawals',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Approve withdrawal (Admin only)
// @route   PUT /api/admin/withdrawals/:id/approve
// @access  Private/Admin
const approveWithdrawal = async (req, res) => {
  try {
    const withdrawal = await Withdrawal.findById(req.params.id).populate('user');

    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal not found'
      });
    }

    if (withdrawal.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending withdrawals can be approved'
      });
    }

    // Approve the withdrawal
    await withdrawal.approve(req.user._id);

    // Deduct balance from user
    await User.findByIdAndUpdate(withdrawal.user._id, {
      $inc: { balance: -withdrawal.amount }
    });

    res.json({
      success: true,
      message: 'Withdrawal approved successfully',
      data: { withdrawal }
    });
  } catch (error) {
    console.error('Approve withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve withdrawal',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Reject withdrawal (Admin only)
// @route   PUT /api/admin/withdrawals/:id/reject
// @access  Private/Admin
const rejectWithdrawal = async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason || reason.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason must be at least 10 characters long'
      });
    }

    const withdrawal = await Withdrawal.findById(req.params.id).populate('user');

    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal not found'
      });
    }

    if (withdrawal.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending withdrawals can be rejected'
      });
    }

    // Reject the withdrawal
    await withdrawal.reject(req.user._id, reason);

    // Refund points to user
    await User.findByIdAndUpdate(withdrawal.user._id, {
      $inc: { points: withdrawal.pointsConverted }
    });

    res.json({
      success: true,
      message: 'Withdrawal rejected successfully',
      data: { withdrawal }
    });
  } catch (error) {
    console.error('Reject withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject withdrawal',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Complete withdrawal (Admin only)
// @route   PUT /api/admin/withdrawals/:id/complete
// @access  Private/Admin
const completeWithdrawal = async (req, res) => {
  try {
    const { transactionId } = req.body;

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: 'Transaction ID is required'
      });
    }

    const withdrawal = await Withdrawal.findById(req.params.id);

    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal not found'
      });
    }

    if (withdrawal.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Only approved withdrawals can be completed'
      });
    }

    // Mark as completed
    await withdrawal.complete(transactionId);

    res.json({
      success: true,
      message: 'Withdrawal completed successfully',
      data: { withdrawal }
    });
  } catch (error) {
    console.error('Complete withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete withdrawal',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get withdrawal statistics (Admin only)
// @route   GET /api/admin/withdrawals/stats
// @access  Private/Admin
const getWithdrawalStats = async (req, res) => {
  try {
    const stats = await Withdrawal.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    const totalWithdrawals = await Withdrawal.countDocuments();
    const totalAmount = await Withdrawal.aggregate([
      { $match: { status: { $in: ['approved', 'completed'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({
      success: true,
      data: {
        totalWithdrawals,
        totalAmountProcessed: totalAmount[0]?.total || 0,
        statusBreakdown: stats
      }
    });
  } catch (error) {
    console.error('Get withdrawal stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get withdrawal statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getUserWithdrawals,
  createWithdrawal,
  getWithdrawal,
  getAllWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  completeWithdrawal,
  getWithdrawalStats
};
