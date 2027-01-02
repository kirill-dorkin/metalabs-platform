import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Order } from "./order";

// Шлюз экрана заказов: пишите по ТЗ в TASK.ts (в корне проекта), шаги 1, 2 и 4.
export class OrdersGateway {
  private orders: Order[] = [{ id: 1, drink: "Латте", ready: false }];
}
