import {
  Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseFilePipeBuilder, ParseIntPipe,
  Post, StreamableFile, UploadedFile, UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Throttle } from "@nestjs/throttler";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { STORAGE } from "../setup";

type Doc = { id: number; title: string; file: string; size: number };

@Injectable()
export class DocsService {
  private docs: Doc[] = [];
  private nextId = 1; // счётчик: после удаления номера не повторяются

  list() { return this.docs.map(({ file, ...rest }) => rest); }

  async save(upload: Express.Multer.File) {
    const file = randomUUID() + ".pdf";
    await mkdir(STORAGE, { recursive: true });
    await writeFile(join(STORAGE, file), upload.buffer);
    const doc = { id: this.nextId++, title: upload.originalname, file, size: upload.size };
    this.docs.push(doc);
    return { id: doc.id, title: doc.title, size: doc.size };
  }

  find(id: number) {
    const doc = this.docs.find((d) => d.id === id);
    if (!doc) throw new NotFoundException("Нет документа " + id);
    return doc;
  }

  async remove(id: number) {
    const doc = this.find(id);
    await unlink(join(STORAGE, doc.file));
    this.docs = this.docs.filter((d) => d.id !== id);
  }
}

@Controller("docs")
export class DocsController {
  constructor(private readonly docs: DocsService) {}

  @Get() list() { return this.docs.list(); }

  @Post()
  @Throttle({ default: { limit: 4, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor("file"))
  upload(
    @UploadedFile(new ParseFilePipeBuilder()
      .addFileTypeValidator({ fileType: "application/pdf" })
      .addMaxSizeValidator({ maxSize: 2 * 1024 * 1024, message: "Файл больше 2 МБ" })
      .build())
    file: Express.Multer.File,
  ) {
    return this.docs.save(file);
  }

  @Get(":id/download")
  download(@Param("id", ParseIntPipe) id: number) {
    const doc = this.docs.find(id);
    return new StreamableFile(createReadStream(join(STORAGE, doc.file)), {
      type: "application/pdf",
      disposition: 'attachment; filename="' + doc.title + '"',
    });
  }

  @Delete(":id") @HttpCode(204)
  async remove(@Param("id", ParseIntPipe) id: number) { await this.docs.remove(id); }
}

@Module({ controllers: [DocsController], providers: [DocsService] })
export class DocsModule {}
