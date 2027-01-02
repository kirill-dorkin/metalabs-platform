import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Message, User, userByToken } from "./people";

// Шлюз чата поддержки: пишите по ТЗ в TASK.ts
@WebSocketGateway()
export class SupportGateway {
  @WebSocketServer()
  server: Server;
}
