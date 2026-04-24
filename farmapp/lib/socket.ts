import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';

let socket: Socket | null = null;

export const getSocket = (userId?: string) => {
  if (!socket && typeof window !== 'undefined') {
    socket = io(SOCKET_URL);
    
    socket.on('connect', () => {
      console.log('[Socket] Connected to server');
      if (userId) {
        socket?.emit('join', userId);
      }
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected from server');
    });
  }

  // If userId changed, rejoin
  if (socket && userId) {
    socket.emit('join', userId);
  }

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
