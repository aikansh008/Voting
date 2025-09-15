const voteService = require('../services/voteService');

/**
 * Socket.IO event handlers for real-time polling
 */

let connectedClients = new Map(); // Track connected clients and their subscribed polls

const setupSocketHandlers = (io) => {
  
  io.on('connection', (socket) => {
    console.log(`📡 Client connected: ${socket.id}`);
    
    // Initialize client data
    connectedClients.set(socket.id, {
      subscribedPolls: new Set()
    });

    /**
     * Join a poll room for real-time updates
     */
    socket.on('join_poll', async (data) => {
      try {
        const { pollId } = data;
        
        if (!pollId) {
          socket.emit('error', { 
            message: 'Poll ID is required to join poll room' 
          });
          return;
        }

        // Join the poll room
        socket.join(`poll_${pollId}`);
        
        // Track subscription
        const clientData = connectedClients.get(socket.id);
        if (clientData) {
          clientData.subscribedPolls.add(pollId);
        }

        // Send current poll results
        try {
          const livePollResults = await voteService.getLivePollResults(pollId);
          socket.emit('poll_results', livePollResults);
          
          console.log(`👤 Client ${socket.id} joined poll room: ${pollId}`);
          socket.emit('joined_poll', { 
            pollId, 
            message: 'Successfully joined poll room' 
          });
        } catch (error) {
          socket.emit('error', { 
            message: 'Failed to get poll results',
            details: error.message
          });
        }
        
      } catch (error) {
        console.error('Error joining poll room:', error);
        socket.emit('error', { 
          message: 'Failed to join poll room' 
        });
      }
    });

    /**
     * Leave a poll room
     */
    socket.on('leave_poll', (data) => {
      try {
        const { pollId } = data;
        
        if (!pollId) {
          socket.emit('error', { 
            message: 'Poll ID is required to leave poll room' 
          });
          return;
        }

        // Leave the poll room
        socket.leave(`poll_${pollId}`);
        
        // Remove from subscription tracking
        const clientData = connectedClients.get(socket.id);
        if (clientData) {
          clientData.subscribedPolls.delete(pollId);
        }

        console.log(`👤 Client ${socket.id} left poll room: ${pollId}`);
        socket.emit('left_poll', { 
          pollId, 
          message: 'Successfully left poll room' 
        });
        
      } catch (error) {
        console.error('Error leaving poll room:', error);
        socket.emit('error', { 
          message: 'Failed to leave poll room' 
        });
      }
    });

    /**
     * Request current poll results
     */
    socket.on('get_poll_results', async (data) => {
      try {
        const { pollId } = data;
        
        if (!pollId) {
          socket.emit('error', { 
            message: 'Poll ID is required to get results' 
          });
          return;
        }

        const livePollResults = await voteService.getLivePollResults(pollId);
        socket.emit('poll_results', livePollResults);
        
      } catch (error) {
        console.error('Error getting poll results:', error);
        socket.emit('error', { 
          message: 'Failed to get poll results',
          details: error.message
        });
      }
    });

    /**
     * Handle vote updates (triggered by API endpoints)
     */
    socket.on('vote_cast', async (data) => {
      try {
        const { pollId } = data;
        
        if (!pollId) {
          return;
        }

        // Broadcast updated results to all clients in the poll room
        const livePollResults = await voteService.getLivePollResults(pollId);
        io.to(`poll_${pollId}`).emit('poll_results', livePollResults);
        
        console.log(`📊 Broadcasting vote update for poll: ${pollId}`);
        
      } catch (error) {
        console.error('Error broadcasting vote update:', error);
      }
    });

    /**
     * Handle client disconnect
     */
    socket.on('disconnect', (reason) => {
      console.log(`📡 Client disconnected: ${socket.id}, reason: ${reason}`);
      
      // Clean up client data
      const clientData = connectedClients.get(socket.id);
      if (clientData) {
        // Leave all subscribed poll rooms
        clientData.subscribedPolls.forEach(pollId => {
          socket.leave(`poll_${pollId}`);
        });
      }
      
      // Remove from connected clients map
      connectedClients.delete(socket.id);
    });

    /**
     * Handle connection errors
     */
    socket.on('error', (error) => {
      console.error(`Socket error for client ${socket.id}:`, error);
    });
  });

  /**
   * Broadcast vote updates to specific poll room
   * This function can be called from controllers when votes are cast
   */
  const broadcastVoteUpdate = async (pollId) => {
    try {
      const livePollResults = await voteService.getLivePollResults(pollId);
      io.to(`poll_${pollId}`).emit('poll_results', livePollResults);
      console.log(`📊 Broadcasting vote update for poll: ${pollId}`);
    } catch (error) {
      console.error('Error broadcasting vote update:', error);
    }
  };

  /**
   * Get connection statistics
   */
  const getConnectionStats = () => {
    const totalConnections = connectedClients.size;
    const pollSubscriptions = new Map();
    
    connectedClients.forEach((clientData) => {
      clientData.subscribedPolls.forEach((pollId) => {
        const count = pollSubscriptions.get(pollId) || 0;
        pollSubscriptions.set(pollId, count + 1);
      });
    });

    return {
      totalConnections,
      pollSubscriptions: Object.fromEntries(pollSubscriptions)
    };
  };

  // Attach utility functions to io object for external access
  io.broadcastVoteUpdate = broadcastVoteUpdate;
  io.getConnectionStats = getConnectionStats;

  // Periodic cleanup (every 5 minutes)
  setInterval(() => {
    const stats = getConnectionStats();
    console.log(`📊 Connection Stats - Total: ${stats.totalConnections}, Poll Subscriptions:`, stats.pollSubscriptions);
  }, 5 * 60 * 1000);
};

module.exports = {
  setupSocketHandlers
};