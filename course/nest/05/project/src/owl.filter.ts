import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";

// любой отказ говорит сова
@Catch(HttpException)
export class OwlFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const code = exception.getStatus();
    host.switchToHttp().getResponse().status(code).json({
      owl: "Уху! " + exception.message,
      code,
    });
  }
}
