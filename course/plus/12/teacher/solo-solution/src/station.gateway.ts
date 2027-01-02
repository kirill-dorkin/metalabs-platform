import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { sensor, settings, Weather } from "./sensor";

@WebSocketGateway()
export class StationGateway {
  private last: Weather = { temp: 18, wind: 4 };
  private viewers = 0;
  private timer?: NodeJS.Timeout;

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    client.emit("weather", this.last);
    this.viewers += 1;
    if (this.viewers === 1) this.timer = setInterval(() => this.measure(), settings.every);
  }

  handleDisconnect() {
    this.viewers -= 1;
    if (this.viewers === 0) clearInterval(this.timer);
  }

  @SubscribeMessage("warn")
  warn(@ConnectedSocket() client: Socket, @MessageBody() text: string) {
    client.broadcast.emit("warn", text);
  }

  private measure() {
    this.last = sensor.read();
    this.server.emit("weather", this.last);
  }
}
