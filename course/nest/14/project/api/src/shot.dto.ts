import { IsIn, Matches } from "class-validator";
import { SHIPS } from "./ships";

export class ShotDto {
  @IsIn(Object.keys(SHIPS), { message: "lake: такого озера нет" }) lake: string;
  @Matches(/^[А-Е][1-6]$/, { message: "cell: от А1 до Е6" }) cell: string;
}
