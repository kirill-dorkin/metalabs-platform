// Exception filter, последний: единый формат ошибок
import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";

@Catch(HttpException)
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const status = exception.getStatus();
    ctx.getResponse().status(status).json({
      error: { status, message: exception.message, path: ctx.getRequest().url },
    });
  }
}
