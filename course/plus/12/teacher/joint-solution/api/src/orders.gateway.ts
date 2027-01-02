import { MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Order } from "./order";

@WebSocketGateway({ cors: { origin: ["http://localhost:5173"] } })
export class OrdersGateway {
  private orders: Order[] = [{ id: 1, drink: "Латте", ready: false }];

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    client.emit("orders", this.orders);
  }

  @SubscribeMessage("order:add")
  add(@MessageBody() body: { drink: string }) {
    const order: Order = { id: this.orders.length + 1, drink: body.drink, ready: false };
    this.orders.push(order);
    this.server.emit("order:new", order);
  }

  @SubscribeMessage("order:ready")
  ready(@MessageBody() id: number) {
    const order = this.orders.find((o) => o.id === id);
    if (!order) return;
    order.ready = true;
    this.server.emit("order:ready", id);
  }
}
