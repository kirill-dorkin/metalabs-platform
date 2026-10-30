import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, Min } from "class-validator";
import { Status } from "./update-status.dto";

export class OrdersQueryDto {
  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status, { message: "$property: new, paid, shipped или cancelled" })
  status?: Status;

  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "$property: целое число" })
  @Min(0, { message: "$property: не меньше 0" })
  minTotal?: number;
}
