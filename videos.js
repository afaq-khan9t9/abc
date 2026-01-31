const express = require('express');
const router = express.Router();
const {
  getVideos,
  getVideo,
  startWatching,
  updateProgress,
  completeVideo,
  createVideo,
  updateVideo,
  deleteVideo,
  getVideoStats
} = require('../controllers/videoController');

const { authenticateToken, requireAdmin } = require('../middleware/auth');
const {
  validateVideoCreation,
  validateId,
  validatePagination
} = require('../middleware/validation');

// Public routes (but require authentication)
router.get('/', authenticateToken, validatePagination, getVideos);
router.get('/:id', authenticateToken, validateId, getVideo);
router.post('/:id/watch', authenticateToken, validateId, startWatching);
router.put('/:id/progress', authenticateToken, validateId, updateProgress);
router.post('/:id/complete', authenticateToken, validateId, completeVideo);

// Admin routes
router.post('/', authenticateToken, requireAdmin, validateVideoCreation, createVideo);
router.put('/:id', authenticateToken, requireAdmin, validateId, validateVideoCreation, updateVideo);
router.delete('/:id', authenticateToken, requireAdmin, validateId, deleteVideo);
router.get('/:id/stats', authenticateToken, requireAdmin, validateId, getVideoStats);

module.exports = router;
