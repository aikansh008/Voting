const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Vote Service - handles all vote-related business logic
 */
class VoteService {
  /**
   * Cast a vote for a poll option
   */
  async castVote(userId, pollOptionId) {
    // Check if poll option exists and get poll info
    const pollOption = await prisma.pollOption.findUnique({
      where: { id: pollOptionId },
      include: {
        poll: {
          select: {
            id: true,
            question: true,
            isPublished: true
          }
        }
      }
    });

    if (!pollOption) {
      throw new Error('Poll option not found');
    }

    if (!pollOption.poll.isPublished) {
      throw new Error('Cannot vote on unpublished poll');
    }

    // Check if user has already voted on this poll
    const existingVote = await prisma.vote.findFirst({
      where: {
        userId,
        pollOption: {
          pollId: pollOption.poll.id
        }
      }
    });

    if (existingVote) {
      throw new Error('You have already voted on this poll');
    }

    // Cast the vote in a transaction to ensure consistency
    const vote = await prisma.$transaction(async (tx) => {
      const newVote = await tx.vote.create({
        data: {
          userId,
          pollOptionId
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          pollOption: {
            include: {
              poll: {
                select: {
                  id: true,
                  question: true
                }
              }
            }
          }
        }
      });

      return newVote;
    });

    return vote;
  }

  /**
   * Change vote to a different option in the same poll
   */
  async changeVote(userId, newPollOptionId) {
    // Check if new poll option exists and get poll info
    const newPollOption = await prisma.pollOption.findUnique({
      where: { id: newPollOptionId },
      include: {
        poll: {
          select: {
            id: true,
            question: true,
            isPublished: true
          }
        }
      }
    });

    if (!newPollOption) {
      throw new Error('Poll option not found');
    }

    if (!newPollOption.poll.isPublished) {
      throw new Error('Cannot vote on unpublished poll');
    }

    // Find existing vote for this poll
    const existingVote = await prisma.vote.findFirst({
      where: {
        userId,
        pollOption: {
          pollId: newPollOption.poll.id
        }
      }
    });

    if (!existingVote) {
      throw new Error('No existing vote found for this poll');
    }

    if (existingVote.pollOptionId === newPollOptionId) {
      throw new Error('You have already voted for this option');
    }

    // Update the vote in a transaction
    const updatedVote = await prisma.$transaction(async (tx) => {
      const vote = await tx.vote.update({
        where: { id: existingVote.id },
        data: {
          pollOptionId: newPollOptionId
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          pollOption: {
            include: {
              poll: {
                select: {
                  id: true,
                  question: true
                }
              }
            }
          }
        }
      });

      return vote;
    });

    return updatedVote;
  }

  /**
   * Remove vote from a poll
   */
  async removeVote(userId, pollId) {
    // Find existing vote for this poll
    const existingVote = await prisma.vote.findFirst({
      where: {
        userId,
        pollOption: {
          pollId
        }
      }
    });

    if (!existingVote) {
      throw new Error('No vote found for this poll');
    }

    await prisma.vote.delete({
      where: { id: existingVote.id }
    });

    return { message: 'Vote removed successfully' };
  }

  /**
   * Get poll results with vote counts
   */
  async getPollResults(pollId) {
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
            }
          }
        }
      }
    });

    if (!poll) {
      throw new Error('Poll not found');
    }

    // Calculate total votes and percentages
    const totalVotes = poll.pollOptions.reduce(
      (sum, option) => sum + option._count.votes,
      0
    );

    const pollWithResults = {
      ...poll,
      totalVotes,
      pollOptions: poll.pollOptions.map(option => ({
        id: option.id,
        text: option.text,
        pollId: option.pollId,
        voteCount: option._count.votes,
        percentage: totalVotes > 0 ? Math.round((option._count.votes / totalVotes) * 100) : 0
      }))
    };

    return pollWithResults;
  }

  /**
   * Get user's voting history
   */
  async getUserVotes(userId, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [votes, total] = await Promise.all([
      prisma.vote.findMany({
        where: { userId },
        skip,
        take: limit,
        include: {
          pollOption: {
            include: {
              poll: {
                select: {
                  id: true,
                  question: true,
                  isPublished: true,
                  createdAt: true,
                  creator: {
                    select: {
                      id: true,
                      name: true,
                      email: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.vote.count({ where: { userId } })
    ]);

    return {
      votes,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalVotes: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1
      }
    };
  }

  /**
   * Check if user has voted on a specific poll
   */
  async hasUserVoted(userId, pollId) {
    const vote = await prisma.vote.findFirst({
      where: {
        userId,
        pollOption: {
          pollId
        }
      },
      include: {
        pollOption: {
          select: {
            id: true,
            text: true
          }
        }
      }
    });

    return {
      hasVoted: !!vote,
      votedOption: vote ? vote.pollOption : null
    };
  }

  /**
   * Get live poll results for real-time updates
   */
  async getLivePollResults(pollId) {
    const pollResults = await this.getPollResults(pollId);
    
    return {
      pollId,
      totalVotes: pollResults.totalVotes,
      options: pollResults.pollOptions.map(option => ({
        id: option.id,
        text: option.text,
        voteCount: option.voteCount,
        percentage: option.percentage
      })),
      lastUpdated: new Date().toISOString()
    };
  }
}

module.exports = new VoteService();