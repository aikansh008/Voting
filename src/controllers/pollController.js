const Joi = require('joi');
const pollService = require('../services/pollService');

/**
 * Poll Controller - handles poll-related HTTP requests
 */
class PollController {
  /**
   * Create a new poll
   */
  async createPoll(req, res, next) {
    try {
      // Validation schema
      const schema = Joi.object({
        question: Joi.string().min(5).max(500).required(),
        options: Joi.array()
          .items(Joi.string().min(1).max(200))
          .min(2)
          .max(10)
          .required(),
        isPublished: Joi.boolean().default(false)
      });

      // Validate request body
      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation error',
          message: error.details[0].message
        });
      }

      const poll = await pollService.createPoll(req.user.id, value);

      res.status(201).json({
        success: true,
        message: 'Poll created successfully',
        data: { poll }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all polls with filtering and pagination
   */
  async getAllPolls(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const isPublished = req.query.isPublished === 'true' ? true : 
                         req.query.isPublished === 'false' ? false : undefined;
      const creatorId = req.query.creatorId;
      const search = req.query.search;

      if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({
          error: 'Invalid pagination parameters',
          message: 'Page must be >= 1 and limit must be between 1 and 100'
        });
      }

      const filters = {
        isPublished,
        creatorId,
        search
      };

      const result = await pollService.getAllPolls(filters, page, limit);

      res.status(200).json({
        success: true,
        message: 'Polls retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get poll by ID
   */
  async getPollById(req, res, next) {
    try {
      const { id } = req.params;
      
      // Get user ID if authenticated (for vote status)
      const userId = req.user ? req.user.id : null;

      const poll = await pollService.getPollById(id, userId);

      res.status(200).json({
        success: true,
        message: 'Poll retrieved successfully',
        data: { poll }
      });
    } catch (error) {
      if (error.message === 'Poll not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Update poll
   */
  async updatePoll(req, res, next) {
    try {
      const { id } = req.params;

      // Validation schema
      const schema = Joi.object({
        question: Joi.string().min(5).max(500),
        isPublished: Joi.boolean()
      }).min(1); // At least one field must be provided

      // Validate request body
      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation error',
          message: error.details[0].message
        });
      }

      const poll = await pollService.updatePoll(id, req.user.id, value);

      res.status(200).json({
        success: true,
        message: 'Poll updated successfully',
        data: { poll }
      });
    } catch (error) {
      if (error.message === 'Poll not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      if (error.message === 'You can only update your own polls' ||
          error.message === 'Cannot modify poll question after votes have been cast') {
        return res.status(403).json({
          error: 'Forbidden',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Delete poll
   */
  async deletePoll(req, res, next) {
    try {
      const { id } = req.params;

      const result = await pollService.deletePoll(id, req.user.id);

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      if (error.message === 'Poll not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      if (error.message === 'You can only delete your own polls') {
        return res.status(403).json({
          error: 'Forbidden',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Get current user's polls
   */
  async getUserPolls(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({
          error: 'Invalid pagination parameters',
          message: 'Page must be >= 1 and limit must be between 1 and 100'
        });
      }

      const result = await pollService.getUserPolls(req.user.id, page, limit);

      res.status(200).json({
        success: true,
        message: 'User polls retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle poll publication status
   */
  async togglePollPublication(req, res, next) {
    try {
      const { id } = req.params;

      const result = await pollService.togglePollPublication(id, req.user.id);

      res.status(200).json({
        success: true,
        message: result.message,
        data: { poll: result }
      });
    } catch (error) {
      if (error.message === 'Poll not found') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      if (error.message === 'You can only modify your own polls') {
        return res.status(403).json({
          error: 'Forbidden',
          message: error.message
        });
      }
      next(error);
    }
  }
}

module.exports = new PollController();