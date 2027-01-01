// Бланк статуса заказа: готовый файл, по нему видно, как записывают DTO.
import { IsEnum } from "class-validator";

export enum Status { New = "new", Paid = "paid", Shipped = "shipped", Cancelled = "cancelled" }

export class UpdateStatusDto {
  @IsEnum(Status, { message: "$property: new, paid, shipped или cancelled" })
  status: Status;
}
