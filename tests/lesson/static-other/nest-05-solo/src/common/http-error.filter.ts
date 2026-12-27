import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common'

@Catch(HttpException)
export class HttpErrorFilter implements ExceptionFilter<HttpException> {
  catch(error: HttpException, host: ArgumentsHost) {
    const http = host.switchToHttp()
    const status = error.getStatus()
    const path = http.getRequest().url
    http.getResponse().status(status).json({ error: { status, message: error.message, path } })
  }
}
