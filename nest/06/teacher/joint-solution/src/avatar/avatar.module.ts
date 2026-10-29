import { Controller, Injectable, MaxFileSizeValidator, Module, ParseFilePipe, FileTypeValidator, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { UPLOADS } from "../setup";

@Injectable()
export class AvatarService {
  // имя от клиента НЕ используем: только наше случайное + расширение по типу
  async save(file: Express.Multer.File) {
    const ext = file.mimetype === "image/png" ? ".png" : ".jpg";
    const name = randomUUID() + ext;
    await mkdir(UPLOADS, { recursive: true });
    await writeFile(join(UPLOADS, name), file.buffer);
    return { url: "/uploads/" + name, size: file.size, type: file.mimetype };
  }
}

@Controller("avatar")
export class AvatarController {
  constructor(private readonly avatars: AvatarService) {}

  @Post()
  @UseInterceptors(FileInterceptor("file"))
  upload(
    @UploadedFile(new ParseFilePipe({
      validators: [
        new MaxFileSizeValidator({ maxSize: 100 * 1024, message: "Файл больше 100 КБ" }),
        new FileTypeValidator({ fileType: /^image\/(png|jpeg)$/ }),
      ],
    }))
    file: Express.Multer.File,
  ) {
    return this.avatars.save(file);
  }
}

@Module({ controllers: [AvatarController], providers: [AvatarService] })
export class AvatarModule {}
