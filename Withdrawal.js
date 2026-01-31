const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 50 // Minimum withdrawal amount in PKR
  },
  currency: {
    type: String,
    default: 'PKR'
  },
  method: {
    type: String,
    enum: ['easypaisa', 'jazzcash', 'bank_transfer'],
    default: 'easypaisa'
  },
  // Easypaisa details
  easypaisaNumber: {
    type: String,
    required: function() { return this.method === 'easypaisa'; },
    match: [/^\d{11}$/, 'Please enter a valid 11-digit Easypaisa number']
  },
  accountHolderName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  // Bank transfer details (if applicable)
  bankDetails: {
    bankName: String,
    accountNumber: String,
    iban: String
  },
  // Status tracking
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending'
  },
  // Processing details
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    trim: true,
    maxlength: 500
  },
  // Transaction details
  transactionId: {
    type: String,
    unique: true,
    sparse: true
  },
  fee: {
    type: Number,
    default: 0
  },
  netAmount: {
    type: Number,
    required: true
  },
  // Conversion details
  pointsConverted: {
    type: Number,
    required: true
  },
  conversionRate: {
    type: Number,
    required: true // Points to PKR conversion rate
  },
  // Additional metadata
  ipAddress: String,
  userAgent: String,
  notes: {
    type: String,
    trim: true,
    maxlength: 1000
  }
}, {
  timestamps: true
});

// Calculate net amount before saving
withdrawalSchema.pre('save', function(next) {
  if (this.isNew) {
    this.netAmount = this.amount - this.fee;
  }
  next();
});

// Virtual for formatted amount
withdrawalSchema.virtual('formattedAmount').get(function() {
  return `${this.currency} ${this.amount.toLocaleString()}`;
});

// Virtual for formatted net amount
withdrawalSchema.virtual('formattedNetAmount').get(function() {
  return `${this.currency} ${this.netAmount.toLocaleString()}`;
});

// Method to approve withdrawal
withdrawalSchema.methods.approve = function(adminId) {
  if (this.status !== 'pending') {
    throw new Error('Only pending withdrawals can be approved');
  }

  this.status = 'approved';
  this.processedBy = adminId;
  this.processedAt = new Date();

  return this.save();
};

// Method to reject withdrawal
withdrawalSchema.methods.reject = function(adminId, reason) {
  if (this.status !== 'pending') {
    throw new Error('Only pending withdrawals can be rejected');
  }

  this.status = 'rejected';
  this.processedBy = adminId;
  this.processedAt = new Date();
  this.rejectionReason = reason;

  return this.save();
};

// Method to mark as completed
withdrawalSchema.methods.complete = function(transactionId) {
  if (this.status !== 'approved') {
    throw new Error('Only approved withdrawals can be completed');
  }

  this.status = 'completed';
  this.transactionId = transactionId;

  return this.save();
};

// Static method to get pending withdrawals
withdrawalSchema.statics.getPendingWithdrawals = function() {
  return this.find({ status: 'pending' })
    .populate('user', 'username email profile')
    .sort({ createdAt: -1 });
};

// Static method to get user's withdrawals
withdrawalSchema.statics.getUserWithdrawals = function(userId) {
  return this.find({ user: userId })
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
