import { BadRequestException, Controller, Injectable, MaxFileSizeValidator, Module, ParseFilePipe, FileTypeValidator, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { UPLOADS } from "../setup";

// расширение по первым байтам файла: имя и тип пишет клиент
export function imageExt(b: Buffer) {
  if (b[0] === 0x89 && b[1] === 0x50) return ".png";
  if (b[0] === 0xff && b[1] === 0xd8) return ".jpg";
  return null;
}

@Injectable()
export class AvatarService {
  // имя от клиента НЕ используем: только наше случайное + расширение по подписи
  async save(file: Express.Multer.File) {
    const ext = imageExt(file.buffer);
    if (!ext) throw new BadRequestException("Файл не похож на картинку");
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
