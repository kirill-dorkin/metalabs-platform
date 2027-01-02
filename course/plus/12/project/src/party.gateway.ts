import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";

// страницу отдаёт этот же сервер, поэтому cors здесь не нужен
@WebSocketGateway()
export class PartyGateway {
  private pulse = 60;
  private people = 0;

// ▸ 1
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    this.people += 1;
    client.emit("pulse", this.pulse);
    this.server.emit("people", this.people);
  }
// ◂

// ▸ 2
  @SubscribeMessage("dance")
  dance(@MessageBody() move: string) {
    this.pulse += 10;
    this.server.emit("pulse", this.pulse);
    this.server.emit("move", move);
  }
// ◂

// ▸ 3
  @SubscribeMessage("hello")
  hello(@ConnectedSocket() client: Socket, @MessageBody() name: string) {
    client.broadcast.emit("hello", name + " машет вам!");
  }
// ◂

// ▸ 4
  @SubscribeMessage("drop")
  drop() {
    let left = 3;
    const timer = setInterval(() => {
      this.server.emit("drop", left);
      if (left === 0) clearInterval(timer);
      left -= 1;
    }, 1000);
  }
// ◂

// ▸ 5
  handleDisconnect() {
    this.people -= 1;
    this.server.emit("people", this.people);
  }
// ◂
}
