import { Body, Controller, Get, Injectable, Module, Post } from "@nestjs/common";
import { ProductsModule, ProductsService } from "../products/products.module";

export type Order = { id: number; productId: number; qty: number };

@Injectable()
export class OrdersService {
  private orders: Order[] = [
    { id: 1, productId: 1, qty: 5 },
    { id: 2, productId: 3, qty: 2 },
    { id: 3, productId: 1, qty: 1 },
    { id: 4, productId: 4, qty: 3 },
  ];
  constructor(private readonly products: ProductsService) {}
  findAll() { return this.orders; }
  create(productId: number, qty: number) {
    this.products.findOne(productId);
    const order = { id: this.orders.length + 1, productId, qty };
    this.orders.push(order);
    return order;
  }
}

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() findAll() { return this.orders.findAll(); }
  @Post() create(@Body() body: { productId: number; qty: number }) { return this.orders.create(body.productId, body.qty); }
}

@Module({ imports: [ProductsModule], controllers: [OrdersController], providers: [OrdersService], exports: [OrdersService] })
export class OrdersModule {}
