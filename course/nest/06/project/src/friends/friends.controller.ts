import { Controller, NotFoundException, Param, Post, Req, Res } from "@nestjs/common";
import { Request, Response } from "express";
import { BLACK_CAT, FISH, GINGER_CAT } from "./gifs";

// Друзья для проверки: каждый отправляет на стену свой файл такой же формой, какую шлёт браузер
const FRIENDS = new Map([
  ["begimai", { from: "Бегимай", file: "cat.gif", type: "image/gif", bytes: GINGER_CAT }],
  ["nurlan", { from: "Нурлан", file: "cat.gif", type: "image/gif", bytes: BLACK_CAT }],
  ["aibek", { from: "Айбек", file: "photo.png", type: "image/png", bytes: Buffer.from("89504e470d0a1a0a", "hex") }],
  ["joker", { from: "Шутник", file: "dance.gif", type: "image/gif", bytes: Buffer.from("Hello! I am a text") }],
  ["timur", { from: "Тимур", file: "fish.gif", type: "image/gif", bytes: FISH }],
]);

@Controller("friends")
export class FriendsController {
  @Post(":name")
  async send(@Param("name") name: string, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const friend = FRIENDS.get(name);
    if (!friend) throw new NotFoundException("Нет такого друга");

    const form = new FormData();
    form.append("from", friend.from);
    form.append("gif", new Blob([friend.bytes], { type: friend.type }), friend.file);
    const answer = await fetch("http://localhost:" + req.socket.localPort + "/gifs", { method: "POST", body: form });

    res.status(answer.status);
    const start = friend.bytes.toString("hex", 0, 3).match(/../g)!.join(" ");
    return { sent: friend.file + ", тип " + friend.type + ", первые байты " + start, ...(await answer.json()) };
  }
}
