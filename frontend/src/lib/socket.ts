import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/auth.store';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function connectSocket(terminal?: string): void {
  const s = getSocket();
  if (!s.connected) s.connect();
  if (terminal) s.emit('join:terminal', terminal);
  const role = useAuthStore.getState().user?.role;
  if (role) s.emit('join:role', role);
}

export function disconnectSocket(): void {
  socket?.disconnect();
}
