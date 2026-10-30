// Аватары — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Injectable, Module } from "@nestjs/common";

@Injectable()
export class AvatarService {
  async save(file: Express.Multer.File) {
    // ШАГ 5
    return { size: file.size, type: file.mimetype };
  }
}

@Controller("avatar")
export class AvatarController {
  constructor(private readonly avatars: AvatarService) {}
  // ШАГ 4: POST /avatar
}

@Module({ controllers: [AvatarController], providers: [AvatarService] })
export class AvatarModule {}
