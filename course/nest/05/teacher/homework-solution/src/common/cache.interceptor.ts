// БОНУС: ответ хранится 60 секунд, повторный запрос не доходит до обработчика
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable, of, tap } from "rxjs";

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private store = new Map<string, { value: unknown; until: number }>();

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const url = context.switchToHttp().getRequest().url;
    const saved = this.store.get(url);
    if (saved && saved.until > Date.now()) return of(saved.value);
    return next.handle().pipe(tap((value) => this.store.set(url, { value, until: Date.now() + 60_000 })));
  }
}
