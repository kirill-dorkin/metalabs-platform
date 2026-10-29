import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsString, Length, Max, Min } from "class-validator";

export class CreateReviewDto {
  @ApiProperty({ example: "Айпери" })
  @IsString() @Length(2, 40, { message: "$property: от 2 до 40 символов" })
  author: string;

  @ApiProperty({ example: 5 })
  @IsInt({ message: "$property: от 1 до 5" }) @Min(1, { message: "$property: от 1 до 5" }) @Max(5, { message: "$property: от 1 до 5" })
  rating: number;

  @ApiProperty({ example: "Классика!" })
  @IsString() @Length(3, 300, { message: "$property: от 3 до 300 символов" })
  text: string;
}
