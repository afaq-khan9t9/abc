const express = require('express');
const router = express.Router();
const {
  getUserWithdrawals,
  createWithdrawal,
  getWithdrawal,
  getAllWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  completeWithdrawal,
  getWithdrawalStats
} = require('../controllers/withdrawalController');

const { authenticateToken, requireAdmin } = require('../middleware/auth');
const {
  validateWithdrawalRequest,
  validateId,
  validatePagination
} = require('../middleware/validation');

// User routes
router.get('/', authenticateToken, validatePagination, getUserWithdrawals);
router.post('/', authenticateToken, validateWithdrawalRequest, createWithdrawal);
router.get('/:id', authenticateToken, validateId, getWithdrawal);

// Admin routes
router.get('/admin/withdrawals', authenticateToken, requireAdmin, validatePagination, getAllWithdrawals);
router.put('/admin/withdrawals/:id/approve', authenticateToken, requireAdmin, validateId, approveWithdrawal);
router.put('/admin/withdrawals/:id/reject', authenticateToken, requireAdmin, validateId, rejectWithdrawal);
router.put('/admin/withdrawals/:id/complete', authenticateToken, requireAdmin, validateId, completeWithdrawal);
router.get('/admin/withdrawals/stats', authenticateToken, requireAdmin, getWithdrawalStats);

module.exports = router;
