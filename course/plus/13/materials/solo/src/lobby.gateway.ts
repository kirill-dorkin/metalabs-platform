import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { PLAYERS } from "./players";

// Шлюз лобби: вход по токену готов, остальное пишите по ТЗ в TASK.ts.
// client.data.name: имя игрока, client.data.code: код комнаты, в которой он сейчас (или undefined)
@WebSocketGateway()
export class LobbyGateway {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const name = PLAYERS.get(client.handshake.auth.token);
    if (!name) {
      client.disconnect();
      return;
    }
    client.data.name = name;
  }
}
