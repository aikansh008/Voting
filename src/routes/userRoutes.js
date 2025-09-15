const express = require('express');
const userController = require('../controllers/userController');
const { authenticateToken } = require('../middlewares/authMiddleware');

const router = express.Router();

/**
 * User Routes - All routes require authentication
 */

// GET /api/users - Get all users with pagination
router.get('/', authenticateToken, userController.getAllUsers);

// GET /api/users/:id - Get user by ID
router.get('/:id', authenticateToken, userController.getUserById);

// PUT /api/users/:id - Update user profile
router.put('/:id', authenticateToken, userController.updateUser);

// PUT /api/users/:id/password - Change user password
router.put('/:id/password', authenticateToken, userController.changePassword);

// DELETE /api/users/:id - Delete user account
router.delete('/:id', authenticateToken, userController.deleteUser);

module.exports = router;