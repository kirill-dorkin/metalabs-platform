// Interceptor оборачивает обработчик: до и после
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable, tap } from "rxjs";
import { TraceService } from "./trace.service";

@Injectable()
export class TimingInterceptor implements NestInterceptor {
  constructor(private readonly trace: TraceService) {}
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    this.trace.add("interceptor: до");
    const res = context.switchToHttp().getResponse();
    const started = Date.now();
    return next.handle().pipe(
      tap(() => {
        this.trace.add("interceptor: после");
        res.setHeader("X-Response-Time", Date.now() - started + "ms");
      }),
    );
  }
}
