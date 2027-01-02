import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Message, nameByToken, ROOMS } from "./members";

// Шлюз клуба: пишите по ТЗ в TASK.ts (в корне проекта), шаги 1, 2, 3 и 4
@WebSocketGateway({ cors: { origin: ["http://localhost:5173"] } })
export class ClubGateway {
  @WebSocketServer()
  server: Server;
}
