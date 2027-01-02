import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { PLAYERS } from "./players";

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

  handleDisconnect(client: Socket) {
    return this.showPlayers(client.data.code);
  }

  @SubscribeMessage("join")
  async join(@ConnectedSocket() client: Socket, @MessageBody() code: unknown) {
    if (typeof code !== "string" || !/^\d{4}$/.test(code)) return { ok: false, error: "Код: четыре цифры" };
    if (client.data.code === code) return { ok: true };
    const before = await this.names(code);
    if (before.length >= 3) return { ok: false, error: "Мест нет" };
    await this.exit(client);
    await client.join(code);
    client.data.code = code;
    await this.showPlayers(code);
    const names = await this.names(code);
    if (names.length === 3) this.server.to(code).emit("start", names[0]);
    return { ok: true };
  }

  @SubscribeMessage("leave")
  async leave(@ConnectedSocket() client: Socket) {
    await this.exit(client);
    return { ok: true };
  }

  private async exit(client: Socket) {
    const code = client.data.code;
    if (!code) return;
    await client.leave(code);
    client.data.code = undefined;
    await this.showPlayers(code);
  }

  private async names(code: string): Promise<string[]> {
    const sockets = await this.server.in(code).fetchSockets();
    return sockets.map((s) => s.data.name);
  }

  private async showPlayers(code: string) {
    this.server.to(code).emit("players", await this.names(code));
  }
}
