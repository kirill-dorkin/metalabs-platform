import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { firstLot, Lot, settings } from "./lot";

// Шлюз аукциона: пишите по ТЗ в TASK.ts (в корне проекта), шаги 1, 2, 3 и 6.
export class AuctionGateway {
  private lot: Lot = { ...firstLot };
}
