// Кэш на 60 секунд: повторный запрос не доходит до обработчика
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Request } from "express";
import { Observable, of, tap } from "rxjs";

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private store = new Map<string, { value: unknown; until: number }>();
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const key = context.switchToHttp().getRequest<Request>().originalUrl;
    const hit = this.store.get(key);
    if (hit && hit.until > Date.now()) return of(hit.value);
    return next.handle().pipe(tap((value) => this.store.set(key, { value, until: Date.now() + 60_000 })));
  }
}
