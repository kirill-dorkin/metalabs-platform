// Ловит всё: ошибки с кодом отвечают своим текстом, остальные 500 без подробностей и строка в журнале
import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import { ErrorsService } from "./errors.service";

@Catch()
export class ErrorsFilter implements ExceptionFilter {
  constructor(private readonly errors: ErrorsService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest();
    const where = req.method + " " + req.url;
    let code = 500;
    let text = "Ошибка сервера";
    if (exception instanceof HttpException) {
      code = exception.getStatus();
      text = exception.message;
    } else {
      const reason = exception instanceof Error ? exception.message : String(exception);
      this.errors.add(where + ": " + reason);
    }
    ctx.getResponse().status(code).json({ ok: false, code, text, where });
  }
}
