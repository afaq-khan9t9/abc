const express = require('express');
const router = express.Router();
const {
  getAds,
  getAd,
  recordImpression,
  recordClick,
  completeAd,
  createAd,
  updateAd,
  deleteAd,
  getAdStats
} = require('../controllers/adController');

const { authenticateToken, requireAdmin } = require('../middleware/auth');
const {
  validateId,
  validatePagination
} = require('../middleware/validation');

// Public routes (but require authentication)
router.get('/', authenticateToken, validatePagination, getAds);
router.get('/:id', authenticateToken, validateId, getAd);
router.post('/:id/impression', authenticateToken, validateId, recordImpression);
router.post('/:id/click', authenticateToken, validateId, recordClick);
router.post('/:id/complete', authenticateToken, validateId, completeAd);

// Admin routes
router.post('/', authenticateToken, requireAdmin, createAd);
router.put('/:id', authenticateToken, requireAdmin, validateId, updateAd);
router.delete('/:id', authenticateToken, requireAdmin, validateId, deleteAd);
router.get('/:id/stats', authenticateToken, requireAdmin, validateId, getAdStats);

module.exports = router;
