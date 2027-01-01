import { BadRequestException, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

type Post = { id: number; from: string; url: string | null };

// папка с гифками, main.ts показывает её всем по адресу /files
export const GIFS = join(process.cwd(), "gifs");
mkdirSync(GIFS, { recursive: true });

@Injectable()
export class WallService {
  private posts: Post[] = [];

  all() {
    return this.posts;
  }

  async add(file: Express.Multer.File, from: string) {
    // ▸ 4
    const b = file.buffer;
    if (b[0] !== 0x47 || b[1] !== 0x49 || b[2] !== 0x46)
      throw new BadRequestException("Внутри файла не гифка");
    // ◂
    const post: Post = { id: this.posts.length + 1, from, url: null };
    let name = file.originalname; // имя, которое написал клиент
    // ▸ 6
    name = randomUUID() + ".gif";
    console.log(from + ": гифка лежит в файле " + name);
    // ◂
    // ▸ 2
    await writeFile(join(GIFS, name), file.buffer);
    post.url = "/files/" + name;
    // ◂
    this.posts.push(post);
    return post;
  }
}
