import { ApiProperty } from "@nestjs/swagger";
import { IsEnum } from "class-validator";

export enum Status { New = "new", Paid = "paid", Shipped = "shipped", Cancelled = "cancelled" }

export class UpdateStatusDto {
  @ApiProperty({ enum: Status })
  @IsEnum(Status, { message: "$property: new, paid, shipped или cancelled" })
  status: Status;
}
