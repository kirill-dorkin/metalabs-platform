import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CityMap } from "./city-map";
import { CreateOrderDto } from "./orders.dto";

export type Order = { id: number; pizza: string; count: number; sum: number; status: string };

const KM_PRICE = 40; // доставка: 40 сом за километр
const MAX_KM = 10; // дальше не возим

@Injectable()
export class OrdersService {
  private menu = [
    { id: 1, name: "Маргарита", price: 500 },
    { id: 2, name: "Пепперони", price: 600 },
    { id: 3, name: "С казы", price: 700 },
  ];
  private orders: Order[] = [];
  private lastId = 0;

  constructor(private map: CityMap) {}

  getMenu() {
    return this.menu;
  }

  create(dto: CreateOrderDto) {
    const pizza = this.menu.find((one) => one.id === dto.pizzaId);
    if (!pizza) throw new NotFoundException("Такой пиццы нет");
    const km = this.map.km(dto.address);
    if (km > MAX_KM) throw new BadRequestException("Слишком далеко");
    this.lastId += 1;
    const sum = pizza.price * dto.count + km * KM_PRICE;
    const order = { id: this.lastId, pizza: pizza.name, count: dto.count, sum, status: "готовим" };
    this.orders.push(order);
    return order;
  }

  find(id: number) {
    const order = this.orders.find((one) => one.id === id);
    if (!order) throw new NotFoundException("Такого заказа нет");
    return order;
  }

  setStatus(id: number, status: string) {
    const order = this.find(id);
    order.status = status;
    return order;
  }

  cancel(id: number) {
    const order = this.find(id);
    if (order.status === "доставлен") throw new ConflictException("Заказ уже доставлен");
    this.orders = this.orders.filter((one) => one.id !== id);
    return order;
  }
}
