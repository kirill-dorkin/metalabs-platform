// Документы — заготовка: список и поиск в памяти. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Injectable, Module, NotFoundException } from "@nestjs/common";

type Doc = { id: number; title: string; file: string; size: number };

@Injectable()
export class DocsService {
  private docs: Doc[] = [];
  private nextId = 1;

  list() { return this.docs.map(({ file, ...rest }) => rest); }

  find(id: number) {
    const doc = this.docs.find((d) => d.id === id);
    if (!doc) throw new NotFoundException("Нет документа " + id);
    return doc;
  }
}

@Controller("docs")
export class DocsController {
  constructor(private readonly docs: DocsService) {}
  @Get() list() { return this.docs.list(); }
}

@Module({ controllers: [DocsController], providers: [DocsService] })
export class DocsModule {}
