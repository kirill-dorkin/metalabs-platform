// Связь с сервером готова. Перед socket.connect() положите токен: socket.auth = { token }
import { io } from "socket.io-client";

export const socket = io("http://localhost:3000", { autoConnect: false });
