const socketIO = require('socket.io');
let io;

/**
 * Initialize Socket.IO
 * @param {http.Server} server - The HTTP server instance
 */
function init(server) {
  io = socketIO(server, {
    cors: {
      origin: "*", // In production, replace with specific origins
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('[Socket] New connection:', socket.id);

    // Join rooms based on user ID
    socket.on('join', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
        console.log(`[Socket] Socket ${socket.id} joined room user:${userId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected:', socket.id);
    });
  });

  return io;
}

/**
 * Get Socket.IO instance
 * @returns {socketIO.Server}
 */
function getIO() {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
}

/**
 * Send real-time notification to a specific user
 * @param {string} userId - Target user ID
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
function notifyUser(userId, event, data) {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
    console.log(`[Socket] Notified user:${userId} with event ${event}`);
  }
}

module.exports = {
  init,
  getIO,
  notifyUser
};
