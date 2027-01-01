// Исправить можно только имя и телефон, правила те же, что в новом заказе
import { PartialType, PickType } from "@nestjs/swagger";
import { CreateOrderDto } from "./create-order.dto";

export class UpdateOrderDto extends PartialType(PickType(CreateOrderDto, ["customer", "phone"])) {}
