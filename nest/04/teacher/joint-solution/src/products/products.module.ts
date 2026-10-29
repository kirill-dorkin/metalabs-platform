import { Body, Controller, Get, Module, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CreateProductDto } from "./dto/create-product.dto";
import { ListQueryDto } from "./dto/list-query.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { ProductsService } from "./products.service";

@ApiTags("products")
@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get() findAll(@Query() query: ListQueryDto) { return this.products.findAll(query); }
  @Get(":id") findOne(@Param("id", ParseIntPipe) id: number) { return this.products.findOne(id); }
  @Post() create(@Body() dto: CreateProductDto) { return this.products.create(dto); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateProductDto) { return this.products.update(id, dto); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
