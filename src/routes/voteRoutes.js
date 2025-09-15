const express = require('express');
const voteController = require('../controllers/voteController');
const { authenticateToken, optionalAuth } = require('../middlewares/authMiddleware');

const router = express.Router();

/**
 * Vote Routes
 */

// POST /api/votes/cast - Cast a vote (protected)
router.post('/cast', authenticateToken, voteController.castVote);

// PUT /api/votes/change - Change vote to different option (protected)
router.put('/change', authenticateToken, voteController.changeVote);

// DELETE /api/votes/poll/:pollId - Remove vote from poll (protected)
router.delete('/poll/:pollId', authenticateToken, voteController.removeVote);

// GET /api/votes/results/:pollId - Get poll results (public)
router.get('/results/:pollId', voteController.getPollResults);

// GET /api/votes/live/:pollId - Get live poll results (public)
router.get('/live/:pollId', voteController.getLivePollResults);

// GET /api/votes/my - Get user's voting history (protected)
router.get('/my', authenticateToken, voteController.getUserVotes);

// GET /api/votes/check/:pollId - Check if user has voted on poll (protected)
router.get('/check/:pollId', authenticateToken, voteController.checkUserVote);

module.exports = router;