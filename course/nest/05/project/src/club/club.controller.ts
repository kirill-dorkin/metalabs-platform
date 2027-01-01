import { CallHandler, Controller, ExecutionContext, Get, Injectable, NestInterceptor, Param, UseGuards, UseInterceptors } from "@nestjs/common";
import { map } from "rxjs";
import { ClubService } from "./club.service";
import { PasswordGuard } from "./password.guard";
import { TablePipe } from "./table.pipe";

// ▸ 3
@Injectable()
class GuestInterceptor implements NestInterceptor {
  private guests = 0;
  intercept(context: ExecutionContext, next: CallHandler) {
    this.guests = this.guests + 1;
    return next.handle().pipe(
      map((answer) => ({ ...answer, guest: this.guests })),
    );
  }
}

@UseInterceptors(GuestInterceptor)
// ◂
@UseGuards(PasswordGuard)
@Controller("club")
export class ClubController {
  constructor(private readonly club: ClubService) {}

  @Get()
  evening() {
    return this.club.evening();
  }

  @Get("tables/:id")
  sit(@Param("id", TablePipe) table: number) {
    return this.club.sit(table);
  }
}
