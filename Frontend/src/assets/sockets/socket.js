import { io } from 'socket.io-client';
import { BACKEND_URL, getAuthToken } from "../../config/api";

const socket = io(BACKEND_URL, {
  autoConnect: false,
  auth: (cb) => {
    cb({ token: getAuthToken() });
  }
});

export function connectSocket(explicitToken) {
  const token = explicitToken || getAuthToken();
  if (!token) return;
  socket.auth = { token };
  if (!socket.connected) {
    socket.connect();
  }
}

export function disconnectSocket() {
  if (socket.connected) {
    socket.disconnect();
  }
}

export default socket;