import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Message, User, userByToken } from "./people";

@WebSocketGateway()
export class SupportGateway {
  private messages: Message[] = [];

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const user = userByToken(client.handshake.auth.token);
    if (!user) {
      client.disconnect();
      return;
    }
    client.data.user = user;
    client.join(user.role === "operator" ? "operators" : "client-" + user.id);
    client.emit("hello", user);
    const mine = user.role === "operator" ? this.messages : this.messages.filter((m) => m.clientId === user.id);
    client.emit("history", mine.slice(-20));
  }

  @SubscribeMessage("ask")
  ask(@ConnectedSocket() client: Socket, @MessageBody() body: any) {
    const user: User = client.data.user;
    return this.send(user.id, user.name, body?.text);
  }

  @SubscribeMessage("answer")
  answer(@ConnectedSocket() client: Socket, @MessageBody() body: any) {
    const user: User = client.data.user;
    if (user.role !== "operator") return { ok: false, error: "Отвечать может только оператор" };
    return this.send(body?.clientId, user.name, body?.text);
  }

  // проверить текст, запомнить и отправить в комнату клиента и операторам
  private send(clientId: number, from: string, raw: unknown) {
    const text = typeof raw === "string" ? raw.trim() : "";
    if (!text || text.length > 200) return { ok: false, error: "Текст: от 1 до 200 символов" };
    const message: Message = { clientId, from, text };
    this.messages.push(message);
    this.server.to("client-" + clientId).to("operators").emit("message", message);
    return { ok: true };
  }
}
