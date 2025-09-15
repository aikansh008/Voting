const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Poll Service - handles all poll-related business logic
 */
class PollService {
  /**
   * Create a new poll with options
   */
  async createPoll(userId, pollData) {
    const { question, options, isPublished = false } = pollData;

    if (!options || options.length < 2) {
      throw new Error('A poll must have at least 2 options');
    }

    if (options.length > 10) {
      throw new Error('A poll cannot have more than 10 options');
    }

    // Create poll with options in a transaction
    const poll = await prisma.$transaction(async (tx) => {
      // Create the poll
      const createdPoll = await tx.poll.create({
        data: {
          question,
          isPublished,
          creatorId: userId
        }
      });

      // Create poll options
      const pollOptions = await Promise.all(
        options.map(optionText =>
          tx.pollOption.create({
            data: {
              text: optionText,
              pollId: createdPoll.id
            }
          })
        )
      );

      return {
        ...createdPoll,
        pollOptions
      };
    });

    return poll;
  }

  /**
   * Get all polls with pagination and optional filtering
   */
  async getAllPolls(filters = {}, page = 1, limit = 10) {
    const { isPublished, creatorId, search } = filters;
    const skip = (page - 1) * limit;

    // Build where clause
    const where = {
      ...(isPublished !== undefined && { isPublished }),
      ...(creatorId && { creatorId }),
      ...(search && {
        question: {
          contains: search,
          mode: 'insensitive'
        }
      })
    };

    const [polls, total] = await Promise.all([
      prisma.poll.findMany({
        where,
        skip,
        take: limit,
        include: {
          creator: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          pollOptions: {
            include: {
              _count: {
                select: {
                  votes: true
                }
              }
            }
          },
          _count: {
            select: {
              pollOptions: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.poll.count({ where })
    ]);

    // Calculate total votes for each poll
    const pollsWithStats = polls.map(poll => {
      const totalVotes = poll.pollOptions.reduce(
        (sum, option) => sum + option._count.votes,
        0
      );

      return {
        ...poll,
        totalVotes,
        pollOptions: poll.pollOptions.map(option => ({
          ...option,
          voteCount: option._count.votes,
          percentage: totalVotes > 0 ? Math.round((option._count.votes / totalVotes) * 100) : 0
        }))
      };
    });

    return {
      polls: pollsWithStats,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalPolls: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1
      }
    };
  }

  /**
   * Get poll by ID with detailed information
   */
  async getPollById(pollId, userId = null) {
    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        pollOptions: {
          include: {
            _count: {
              select: {
                votes: true
              }
            },
            ...(userId && {
              votes: {
                where: { userId },
                select: { id: true }
              }
            })
          }
        }
      }
    });

    if (!poll) {
      throw new Error('Poll not found');
    }

    // Calculate total votes and user voting status
    const totalVotes = poll.pollOptions.reduce(
      (sum, option) => sum + option._count.votes,
      0
    );

    const userHasVoted = userId ? poll.pollOptions.some(option => option.votes && option.votes.length > 0) : false;

    return {
      ...poll,
      totalVotes,
      userHasVoted,
      pollOptions: poll.pollOptions.map(option => ({
        id: option.id,
        text: option.text,
        pollId: option.pollId,
        voteCount: option._count.votes,
        percentage: totalVotes > 0 ? Math.round((option._count.votes / totalVotes) * 100) : 0,
        userVoted: userId ? (option.votes && option.votes.length > 0) : false
      }))
    };
  }

  /**
   * Update poll
   */
  async updatePoll(pollId, userId, updateData) {
    const { question, isPublished } = updateData;

    // Check if poll exists and user is the creator
    const existingPoll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        _count: {
          select: {
            pollOptions: {
              where: {
                votes: {
                  some: {}
                }
              }
            }
          }
        }
      }
    });

    if (!existingPoll) {
      throw new Error('Poll not found');
    }

    if (existingPoll.creatorId !== userId) {
      throw new Error('You can only update your own polls');
    }

    // If poll has votes, only allow changing isPublished status
    if (existingPoll._count.pollOptions > 0 && question) {
      throw new Error('Cannot modify poll question after votes have been cast');
    }

    const updatedPoll = await prisma.poll.update({
      where: { id: pollId },
      data: {
        ...(question && { question }),
        ...(isPublished !== undefined && { isPublished })
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        pollOptions: {
          include: {
            _count: {
              select: {
                votes: true
              }
            }
          }
        }
      }
    });

    return updatedPoll;
  }

  /**
   * Delete poll
   */
  async deletePoll(pollId, userId) {
    // Check if poll exists and user is the creator
    const existingPoll = await prisma.poll.findUnique({
      where: { id: pollId }
    });

    if (!existingPoll) {
      throw new Error('Poll not found');
    }

    if (existingPoll.creatorId !== userId) {
      throw new Error('You can only delete your own polls');
    }

    await prisma.poll.delete({
      where: { id: pollId }
    });

    return { message: 'Poll deleted successfully' };
  }

  /**
   * Get polls created by a specific user
   */
  async getUserPolls(userId, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [polls, total] = await Promise.all([
      prisma.poll.findMany({
        where: { creatorId: userId },
        skip,
        take: limit,
        include: {
          pollOptions: {
            include: {
              _count: {
                select: {
                  votes: true
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.poll.count({ where: { creatorId: userId } })
    ]);

    // Calculate total votes for each poll
    const pollsWithStats = polls.map(poll => {
      const totalVotes = poll.pollOptions.reduce(
        (sum, option) => sum + option._count.votes,
        0
      );

      return {
        ...poll,
        totalVotes,
        pollOptions: poll.pollOptions.map(option => ({
          ...option,
          voteCount: option._count.votes,
          percentage: totalVotes > 0 ? Math.round((option._count.votes / totalVotes) * 100) : 0
        }))
      };
    });

    return {
      polls: pollsWithStats,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalPolls: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1
      }
    };
  }

  /**
   * Publish/unpublish poll
   */
  async togglePollPublication(pollId, userId) {
    const poll = await prisma.poll.findUnique({
      where: { id: pollId }
    });

    if (!poll) {
      throw new Error('Poll not found');
    }

    if (poll.creatorId !== userId) {
      throw new Error('You can only modify your own polls');
    }

    const updatedPoll = await prisma.poll.update({
      where: { id: pollId },
      data: {
        isPublished: !poll.isPublished
      }
    });

    return {
      ...updatedPoll,
      message: `Poll ${updatedPoll.isPublished ? 'published' : 'unpublished'} successfully`
    };
  }
}

module.exports = new PollService();