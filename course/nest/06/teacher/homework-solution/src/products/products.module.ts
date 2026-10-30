import {
  BadRequestException, Controller, Delete, FileTypeValidator, Get, HttpCode, Injectable, MaxFileSizeValidator, Module,
  NotFoundException, Param, ParseFilePipe, ParseIntPipe, Post, UploadedFile, UploadedFiles, UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { Throttle } from "@nestjs/throttler";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { IMAGES } from "../setup";
import { imageExt } from "./images";

type Product = { id: number; title: string; image: string | null; gallery: string[] };

const imagePipe = () => new ParseFilePipe({
  validators: [
    new MaxFileSizeValidator({ maxSize: 300 * 1024, message: "Картинка больше 300 КБ" }),
    new FileTypeValidator({ fileType: /^image\/(png|jpeg|webp)$/ }),
  ],
});

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", image: null, gallery: [] },
    { id: 2, title: "Кофе", image: null, gallery: [] },
  ];

  find(id: number) {
    const p = this.products.find((x) => x.id === id);
    if (!p) throw new NotFoundException("Нет товара " + id);
    return p;
  }

  private async store(file: Express.Multer.File) {
    const ext = imageExt(file.buffer);
    if (!ext) throw new BadRequestException("Файл не похож на картинку");
    const name = randomUUID() + ext;
    await mkdir(IMAGES, { recursive: true });
    await writeFile(join(IMAGES, name), file.buffer);
    return "/images/" + name;
  }

  private async drop(url: string | null) {
    if (url) await rm(join(IMAGES, basename(url)), { force: true });
  }

  async setImage(id: number, file: Express.Multer.File) {
    const p = this.find(id);
    const url = await this.store(file);
    await this.drop(p.image); // старая картинка больше не нужна
    p.image = url;
    return p;
  }

  async removeImage(id: number) {
    const p = this.find(id);
    await this.drop(p.image);
    p.image = null;
  }

  async addGallery(id: number, files: Express.Multer.File[]) {
    const p = this.find(id);
    for (const f of files) p.gallery.push(await this.store(f));
    return p;
  }
}

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get(":id") one(@Param("id", ParseIntPipe) id: number) { return this.products.find(id); }

  @Post(":id/image")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor("file"))
  setImage(@Param("id", ParseIntPipe) id: number, @UploadedFile(imagePipe()) file: Express.Multer.File) {
    return this.products.setImage(id, file);
  }

  @Delete(":id/image") @HttpCode(204)
  async removeImage(@Param("id", ParseIntPipe) id: number) { await this.products.removeImage(id); }

  @Post(":id/gallery")
  @UseInterceptors(FilesInterceptor("files", 3))
  gallery(@Param("id", ParseIntPipe) id: number, @UploadedFiles(imagePipe()) files: Express.Multer.File[]) {
    return this.products.addGallery(id, files);
  }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
