const express = require('express');
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middlewares/authMiddleware');

const router = express.Router();

/**
 * Authentication Routes
 */

// POST /api/auth/register - Register a new user
router.post('/register', authController.register);

// POST /api/auth/login - Login user
router.post('/login', authController.login);

// GET /api/auth/profile - Get current user profile (protected)
router.get('/profile', authenticateToken, authController.getProfile);

// POST /api/auth/logout - Logout user (protected)
router.post('/logout', authenticateToken, authController.logout);

module.exports = router;