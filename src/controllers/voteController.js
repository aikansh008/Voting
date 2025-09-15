const Joi = require('joi');
const voteService = require('../services/voteService');

/**
 * Vote Controller - handles vote-related HTTP requests
 */
class VoteController {
  /**
   * Cast a vote for a poll option
   */
  async castVote(req, res, next) {
    try {
      // Validation schema
      const schema = Joi.object({
        pollOptionId: Joi.string().required()
      });

      // Validate request body
      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation error',
          message: error.details[0].message
        });
      }

      const vote = await voteService.castVote(req.user.id, value.pollOptionId);

      // Broadcast real-time update to all clients in the poll room
      if (req.app.get('io')) {
        const io = req.app.get('io');
        if (io.broadcastVoteUpdate) {
          await io.broadcastVoteUpdate(vote.pollOption.poll.id);
        }
      }

      res.status(201).json({
        success: true,
        message: 'Vote cast successfully',
        data: { vote }
      });
    } catch (error) {
      if (error.message === 'Poll option not found' || 
          error.message === 'No existing vote found for this poll') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      if (error.message === 'You have already voted on this poll' ||
          error.message === 'Cannot vote on unpublished poll') {
        return res.status(400).json({
          error: 'Invalid request',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Change vote to a different option
   */
  async changeVote(req, res, next) {
    try {
      // Validation schema
      const schema = Joi.object({
        newPollOptionId: Joi.string().required()
      });

      // Validate request body
      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation error',
          message: error.details[0].message
        });
      }

      const vote = await voteService.changeVote(req.user.id, value.newPollOptionId);

      // Broadcast real-time update to all clients in the poll room
      if (req.app.get('io')) {
        const io = req.app.get('io');
        if (io.broadcastVoteUpdate) {
          await io.broadcastVoteUpdate(vote.pollOption.poll.id);
        }
      }

      res.status(200).json({
        success: true,
        message: 'Vote changed successfully',
        data: { vote }
      });
    } catch (error) {
      if (error.message === 'Poll option not found' || 
          error.message === 'No existing vote found for this poll') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      if (error.message === 'You have already voted for this option' ||
          error.message === 'Cannot vote on unpublished poll') {
        return res.status(400).json({
          error: 'Invalid request',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Remove vote from a poll
   */
  async removeVote(req, res, next) {
    try {
      const { pollId } = req.params;

      const result = await voteService.removeVote(req.user.id, pollId);

      // Broadcast real-time update to all clients in the poll room
      if (req.app.get('io')) {
        const io = req.app.get('io');
        if (io.broadcastVoteUpdate) {
          await io.broadcastVoteUpdate(pollId);
        }
      }

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      if (error.message === 'No vote found for this poll') {
        return res.status(404).json({
          error: 'Not found',
          message: error.message
        });
      }
      next(error);
    }
  }

  /**
   * Get poll results
   */
  async getPollResults(req, res, next) {
    try {
      const { pollId } = req.params;

      const results = await voteService.getPollResults(pollId);

      res.status(200).json({
        success: true,
        message: 'Poll results retrieved successfully',
        data: { results }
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
   * Get user's voting history
   */
  async getUserVotes(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({
          error: 'Invalid pagination parameters',
          message: 'Page must be >= 1 and limit must be between 1 and 100'
        });
      }

      const result = await voteService.getUserVotes(req.user.id, page, limit);

      res.status(200).json({
        success: true,
        message: 'User votes retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Check if user has voted on a specific poll
   */
  async checkUserVote(req, res, next) {
    try {
      const { pollId } = req.params;

      const result = await voteService.hasUserVoted(req.user.id, pollId);

      res.status(200).json({
        success: true,
        message: 'Vote status retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get live poll results (for real-time updates)
   */
  async getLivePollResults(req, res, next) {
    try {
      const { pollId } = req.params;

      const results = await voteService.getLivePollResults(pollId);

      res.status(200).json({
        success: true,
        message: 'Live poll results retrieved successfully',
        data: results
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
}

module.exports = new VoteController();