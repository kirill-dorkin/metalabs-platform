import { io } from "socket.io-client";

// autoConnect: false: сначала подписка на события, потом connect() в эффекте
export const socket = io("http://localhost:3000", { autoConnect: false });
