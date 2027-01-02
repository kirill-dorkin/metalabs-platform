import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { sensor, settings, Weather } from "./sensor";

// Шлюз метеостанции: пишите по ТЗ в TASK.ts.
@WebSocketGateway()
export class StationGateway {
  private last: Weather = { temp: 18, wind: 4 };
}
