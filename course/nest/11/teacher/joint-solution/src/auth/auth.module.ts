import { Body, Controller, Get, HttpCode, Module, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { ReadersService } from "../readers/readers.service";
import { ChangePinDto, LoginDto, RegisterDto } from "./dto";

@Controller()
export class AuthController {
  constructor(private readonly readers: ReadersService) {}

  @Post("auth/register") register(@Body() dto: RegisterDto) { return this.readers.create(dto.card, dto.name, dto.pin); }

  // вход ничего не создаёт: 200, а не 201. Токен выдадим на уроке 12
  @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.readers.verify(dto.card, dto.pin); }

  @Get("readers/:id") one(@Param("id", ParseIntPipe) id: number) { return this.readers.findOne(id); }

  @Patch("readers/:id/pin") @HttpCode(204)
  async changePin(@Param("id", ParseIntPipe) id: number, @Body() dto: ChangePinDto) {
    await this.readers.changePin(id, dto.oldPin, dto.newPin);
  }
}

@Module({ controllers: [AuthController], providers: [ReadersService] })
export class AuthModule {}
