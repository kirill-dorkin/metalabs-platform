import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { firstLot, Lot, settings } from "./lot";

@WebSocketGateway({ cors: { origin: ["http://localhost:5173"] } })
export class AuctionGateway {
  private lot: Lot = { ...firstLot };
  private viewers = 0;
  private sold = false;
  private timer?: NodeJS.Timeout;

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    client.emit("lot", this.lot);
    this.viewers += 1;
    this.server.emit("viewers", this.viewers);
  }

  handleDisconnect() {
    this.viewers -= 1;
    this.server.emit("viewers", this.viewers);
  }

  @SubscribeMessage("bid")
  bid(@ConnectedSocket() client: Socket, @MessageBody() body: { name: string; amount: number }) {
    if (this.sold) {
      client.emit("bid:error", "Торги закончены");
      return;
    }
    if (body.amount <= this.lot.price) {
      client.emit("bid:error", "Ставка должна быть больше " + this.lot.price);
      return;
    }
    this.lot = { ...this.lot, price: body.amount, leader: body.name };
    this.server.emit("lot", this.lot);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.finish(), settings.soldAfter);
  }

  private finish() {
    this.sold = true;
    this.server.emit("sold", this.lot);
  }
}
