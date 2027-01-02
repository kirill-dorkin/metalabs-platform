import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { CAPTAIN, CREW, Message, ROOMS } from "./crew";

@WebSocketGateway()
export class ChatGateway {
  private history: Record<string, Message[]> = { мостик: [], двигатели: [] };

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
// ▸ 1
    const name = CREW.get(client.handshake.auth.token);
    if (!name) return client.disconnect();
    client.data.name = name;
    client.emit("hello", name);
// ◂
  }

  @SubscribeMessage("enter")
  async enter(@ConnectedSocket() client: Socket, @MessageBody() room: string) {
// ▸ 2
    if (!ROOMS.includes(room)) return "Такого отсека нет";
    await client.join(room);
    client.data.room = room;
    client.emit("history", this.history[room]);
// ◂
// ▸ 4
    await this.showCrew(room);
  }

  handleDisconnect(client: Socket) {
    return this.showCrew(client.data.room);
  }

  async showCrew(room: string) {
    const people = await this.server.in(room).fetchSockets();
    const names = people.map((p) => p.data.name);
    this.server.to(room).emit("crew", names);
// ◂
  }

  @SubscribeMessage("say")
  say(@ConnectedSocket() client: Socket, @MessageBody() text: unknown) {
// ▸ 3
    const { name, room } = client.data;
    if (!room || typeof text !== "string") return "Не отправлено";
    if (!text.trim()) return "Сообщение пустое";
    const message = { from: name, text: text.slice(0, 200) };
    this.history[room].push(message);
    this.server.to(room).emit("message", message);
    return "Доставлено";
// ◂
  }

// ▸ 5
  @SubscribeMessage("alarm")
  alarm(@ConnectedSocket() client: Socket) {
    if (client.data.name !== CAPTAIN) return "Вы не капитан";
    this.server.emit("alarm", "Всем надеть шлемы!");
    return "Тревога объявлена";
  }
// ◂
}
