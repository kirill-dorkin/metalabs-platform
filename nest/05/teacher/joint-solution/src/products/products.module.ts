import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, Post, UseGuards, UseInterceptors } from "@nestjs/common";
import { ApiKeyGuard } from "../common/api-key.guard";
import { ParseIdPipe } from "../common/parse-id.pipe";
import { TimingInterceptor } from "../common/timing.interceptor";
import { TraceService } from "../common/trace.service";

type Product = { id: number; title: string; price: number };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", price: 60 },
    { id: 2, title: "Кофе", price: 120 },
    { id: 3, title: "Сок", price: 90 },
  ];
  findAll() { return this.products; }
  findOne(id: number) {
    const p = this.products.find((x) => x.id === id);
    if (!p) throw new NotFoundException("Нет товара " + id);
    return p;
  }
  create(body: { title: string; price: number }) {
    const p = { id: this.products.length + 1, ...body };
    this.products.push(p);
    return p;
  }
}

@Controller("products")
@UseGuards(ApiKeyGuard)
@UseInterceptors(TimingInterceptor)
export class ProductsController {
  constructor(private readonly products: ProductsService, private readonly trace: TraceService) {}

  @Get() findAll() { this.trace.add("handler"); return this.products.findAll(); }
  @Get(":id") findOne(@Param("id", ParseIdPipe) id: number) { this.trace.add("handler"); return this.products.findOne(id); }
  @Post() create(@Body() body: { title: string; price: number }) { this.trace.add("handler"); return this.products.create(body); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
