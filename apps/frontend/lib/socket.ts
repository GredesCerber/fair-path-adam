import { io, Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@fairpath/shared';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: TypedSocket | null = null;

const STORAGE_KEY_USER_ID = 'fairpath:userId';
const STORAGE_KEY_ACCESS_TOKEN = 'accessToken';

// Generate or retrieve user ID
function ensureUserId(): string {
  if (typeof window === 'undefined') {
    return 'anonymous';
  }
  
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY_USER_ID);
    if (existing && existing.trim()) {
      return existing;
    }
    
    const generated = window.crypto?.randomUUID?.() ?? `guest-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(STORAGE_KEY_USER_ID, generated);
    return generated;
  } catch {
    return `guest-${Math.random().toString(36).slice(2, 10)}`;
  }
}

// Get stored access token
function getAccessToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  
  try {
    return window.localStorage.getItem(STORAGE_KEY_ACCESS_TOKEN);
  } catch {
    return null;
  }
}

// Get or create socket instance
export function getSocket(): TypedSocket {
  if (socket && socket.connected) {
    return socket;
  }
  
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200';
  const userId = ensureUserId();
  const token = getAccessToken();
  
  socket = io(backendUrl, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: {
      userId,
      ...(token && { token }),
    },
  });
  
  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket!.id);
  });
  
  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });
  
  socket.on('connect_error', (error) => {
    console.error('[Socket] Connection error:', error);
  });
  
  return socket;
}

// Connect socket
export function connectSocket(): void {
  const sock = getSocket();
  if (!sock.connected) {
    sock.connect();
  }
}

// Disconnect socket
export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
  }
}

// Update socket user ID
export function syncSocketUserId(userId: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  
  try {
    window.localStorage.setItem(STORAGE_KEY_USER_ID, userId);
  } catch {
    // Ignore
  }
  
  const sock = getSocket();
  if (sock.auth && typeof sock.auth === 'object') {
    (sock.auth as Record<string, unknown>).userId = userId;
  }
  
  if (sock.connected) {
    sock.disconnect();
    sock.connect();
  }
}

// Update socket auth token
export function syncSocketAuthToken(token: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  
  try {
    if (token) {
      window.localStorage.setItem(STORAGE_KEY_ACCESS_TOKEN, token);
    } else {
      window.localStorage.removeItem(STORAGE_KEY_ACCESS_TOKEN);
    }
  } catch {
    // Ignore
  }
  
  const sock = getSocket();
  if (sock.auth && typeof sock.auth === 'object') {
    if (token) {
      (sock.auth as Record<string, unknown>).token = token;
    } else {
      delete (sock.auth as Record<string, unknown>).token;
    }
  }
  
  if (sock.connected) {
    sock.disconnect();
    sock.connect();
  }
}
