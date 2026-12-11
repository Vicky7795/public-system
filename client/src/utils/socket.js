import { io } from 'socket.io-client';
import { API_URL } from '../config';

const SOCKET_URL = API_URL ? API_URL.replace(/\/api$/, '') : undefined;

const socket = io(SOCKET_URL, {
    autoConnect: false,
    transports: ['websocket', 'polling'],
});

export default socket;
