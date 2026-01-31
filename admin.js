const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getDashboardStats,
  setConversionRate,
  getSettings
} = require('../controllers/adminController');

const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { validateId, validatePagination } = require('../middleware/validation');

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireAdmin);

// User management
router.get('/users', validatePagination, getUsers);
router.get('/users/:id', validateId, getUser);
router.put('/users/:id', validateId, updateUser);
router.delete('/users/:id', validateId, deleteUser);

// Dashboard and statistics
router.get('/dashboard', getDashboardStats);

// Settings
router.get('/settings', getSettings);
router.put('/settings/conversion-rate', setConversionRate);

module.exports = router;
