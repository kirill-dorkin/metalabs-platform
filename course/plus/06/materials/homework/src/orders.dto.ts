import { IsIn, IsInt, IsString, MinLength, Min } from "class-validator";

export class CreateOrderDto {
  @IsInt()
  pizzaId: number;

  @IsInt()
  @Min(0)
  count: number;

  @IsString()
  @MinLength(3)
  address: string;
}

export class StatusDto {
  @IsIn(["готовим", "в пути", "доставлен"])
  status: string;
}
