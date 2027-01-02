import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Message, nameByToken, ROOMS } from "./members";

@WebSocketGateway({ cors: { origin: ["http://localhost:5173"] } })
export class ClubGateway {
  private history: Record<string, Message[]> = { музыка: [], кино: [], спорт: [] };
  private lastId = 0;

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const name = nameByToken(client.handshake.auth.token);
    if (!name) {
      client.disconnect();
      return;
    }
    client.data.name = name;
    client.emit("me", name);
  }

  handleDisconnect(client: Socket) {
    return this.showPeople(client.data.room);
  }

  @SubscribeMessage("room:join")
  async join(@ConnectedSocket() client: Socket, @MessageBody() room: string) {
    if (!ROOMS.includes(room)) return { ok: false, error: "Нет такой комнаты" };
    const old = client.data.room;
    if (old && old !== room) {
      await client.leave(old);
      await this.showPeople(old);
    }
    await client.join(room);
    client.data.room = room;
    await this.showPeople(room);
    return { ok: true, history: this.history[room].slice(-20) };
  }

  @SubscribeMessage("message:send")
  send(@ConnectedSocket() client: Socket, @MessageBody() raw: unknown) {
    const { name, room } = client.data;
    if (!room) return { ok: false, error: "Сначала выберите комнату" };
    const text = typeof raw === "string" ? raw.trim() : "";
    if (!text || text.length > 300) return { ok: false, error: "Текст: от 1 до 300 символов" };
    this.lastId += 1;
    const message: Message = { id: this.lastId, from: name, text };
    this.history[room].push(message);
    this.server.to(room).emit("message", message);
    return { ok: true };
  }

  private async showPeople(room: string) {
    const sockets = await this.server.in(room).fetchSockets();
    const names = sockets.map((s) => s.data.name);
    this.server.to(room).emit("people", names.filter((n, i) => names.indexOf(n) === i));
  }

  // ── БОНУС: печатает ──
  @SubscribeMessage("typing")
  typing(@ConnectedSocket() client: Socket) {
    const { name, room } = client.data;
    if (room) client.to(room).emit("typing", name);
  }
}
