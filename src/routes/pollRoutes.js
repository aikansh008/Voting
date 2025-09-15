const express = require('express');
const pollController = require('../controllers/pollController');
const { authenticateToken, optionalAuth } = require('../middlewares/authMiddleware');

const router = express.Router();

/**
 * Poll Routes
 */

// GET /api/polls - Get all polls (public with optional auth for vote status)
router.get('/', optionalAuth, pollController.getAllPolls);

// GET /api/polls/my - Get current user's polls (protected)
router.get('/my', authenticateToken, pollController.getUserPolls);

// GET /api/polls/:id - Get poll by ID (public with optional auth for vote status)
router.get('/:id', optionalAuth, pollController.getPollById);

// POST /api/polls - Create new poll (protected)
router.post('/', authenticateToken, pollController.createPoll);

// PUT /api/polls/:id - Update poll (protected, owner only)
router.put('/:id', authenticateToken, pollController.updatePoll);

// PUT /api/polls/:id/toggle-publication - Toggle poll publication status (protected, owner only)
router.put('/:id/toggle-publication', authenticateToken, pollController.togglePollPublication);

// DELETE /api/polls/:id - Delete poll (protected, owner only)
router.delete('/:id', authenticateToken, pollController.deletePoll);

module.exports = router;