const Joi = require('joi');
const userService = require('../services/userService');

/**
 * User Controller - handles user-related HTTP requests
 */
class UserController {
  /**
   * Get all users with pagination
   */
  async getAllUsers(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({
          error: 'Invalid pagination parameters',
          message: 'Page must be >= 1 and limit must be between 1 and 100'
        });
      }

      const result = await userService.getAllUsers(page, limit);

      res.status(200).json({
        success: true,
        message: 'Users retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(req, res, next) {
    try {
      const { id } = req.params;

      const user = await userService.getUserById(id);

      res.status(200).json({
        success: true,
        message: 'User retrieved successfully',
        data: { user }
      });
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Update user profile
   */
  async updateUser(req, res, next) {
    try {
      const { id } = req.params;
      
      // Only allow users to update their own profile
      if (req.user.id !== id) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'You can only update your own profile'
        });
      }

      // Validation schema
      const schema = Joi.object({
        name: Joi.string().min(2).max(50),
        email: Joi.string().email()
      }).min(1); // At least one field must be provided

      // Validate request body
      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation error',
          message: error.details[0].message
        });
      }

      const user = await userService.updateUser(id, value);

      res.status(200).json({
        success: true,
        message: 'User updated successfully',
        data: { user }
      });
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      if (error.message === 'Email is already taken') {
        return res.status(400).json({
          error: 'Validation error',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Change user password
   */
  async changePassword(req, res, next) {
    try {
      const { id } = req.params;
      
      // Only allow users to change their own password
      if (req.user.id !== id) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'You can only change your own password'
        });
      }

      // Validation schema
      const schema = Joi.object({
        currentPassword: Joi.string().required(),
        newPassword: Joi.string().min(6).max(100).required()
      });

      // Validate request body
      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation error',
          message: error.details[0].message
        });
      }

      const result = await userService.changePassword(id, value);

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      if (error.message === 'Current password is incorrect') {
        return res.status(400).json({
          error: 'Invalid password',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Delete user account
   */
  async deleteUser(req, res, next) {
    try {
      const { id } = req.params;
      
      // Only allow users to delete their own account
      if (req.user.id !== id) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'You can only delete your own account'
        });
      }

      const result = await userService.deleteUser(id);

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      next(error);
    }
  }
}

module.exports = new UserController();