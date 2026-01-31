const express = require('express');
const router = express.Router();
const {
  getQuizzes,
  getQuiz,
  submitQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getQuizStats
} = require('../controllers/quizController');

const { authenticateToken, requireAdmin } = require('../middleware/auth');
const {
  validateQuizCreation,
  validateId,
  validatePagination
} = require('../middleware/validation');

// Public routes (but require authentication)
router.get('/', authenticateToken, validatePagination, getQuizzes);
router.get('/:id', authenticateToken, validateId, getQuiz);
router.post('/:id/submit', authenticateToken, validateId, submitQuiz);

// Admin routes
router.post('/', authenticateToken, requireAdmin, validateQuizCreation, createQuiz);
router.put('/:id', authenticateToken, requireAdmin, validateId, validateQuizCreation, updateQuiz);
router.delete('/:id', authenticateToken, requireAdmin, validateId, deleteQuiz);
router.get('/:id/stats', authenticateToken, requireAdmin, validateId, getQuizStats);

module.exports = router;
