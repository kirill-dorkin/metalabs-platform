// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ПЕРЕСОЗДАЁТ базу (миграции), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";

type Pick = (data: any) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : JSON.stringify(d);

// пользователь; поля, о которых не просили, видно сразу
const user: Pick = (d) => {
  if (!d?.email) return plain(d);
  const extra = Object.keys(d).filter((k) => !["id", "email", "name", "createdAt"].includes(k));
  return "#" + d.id + " " + d.name + " · " + d.email + (extra.length ? " · ЛИШНЕЕ В ОТВЕТЕ: " + extra.join(", ") : " · без пароля ✓");
};
const raw: Pick = (d) => (d?.statusCode ? plain(d) : JSON.stringify(d));

let base = "";
async function show(method: string, path: string, body?: unknown, pick: Pick = plain, headers: Record<string, string> = {}) {
  const init: RequestInit = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.headers = { ...headers, "Content-Type": "application/json" };
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const res = await fetch(base + path, init);
  const type = res.headers.get("content-type") ?? "";
  const text = await res.text();
  let summary = text;
  if (type.includes("application/json")) {
    try { summary = pick(JSON.parse(text)); } catch { summary = "не JSON: " + text; }
  }
  console.log(method + " " + path + " → " + res.status + (summary ? " · " + summary : ""));
}

// имя миграции под этим номером, какой её запомнила база
async function migration(prisma: PrismaService, n: number) {
  const rows = await prisma.$queryRaw<{ migration_name: string }[]>`SELECT migration_name FROM _prisma_migrations ORDER BY migration_name`.catch(() => []);
  return "Миграция " + n + ": " + (rows[n - 1]?.migration_name.replace(/^\d+_/, "") ?? "ещё нет");
}
// вся строка пользователя прямо из базы: так её увидел бы вор
async function row(prisma: PrismaService, id: number): Promise<any> {
  const rows = await prisma.$queryRaw<any[]>`SELECT * FROM User WHERE id = ${id}`.catch(() => []);
  return rows[0];
}
// хэш это или что-то другое
function hashInfo(value: unknown, empty: string) {
  const hash = String(value ?? "");
  return /^\$2[aby]\$10\$/.test(hash) ? "хэш bcrypt, " + hash.length + " знаков" : hash ? "не хэш: " + hash.slice(0, 20) : empty;
}
// несколько входов подряд, печатаем только коды
async function codes(label: string, bodies: unknown[]) {
  const list: number[] = [];
  for (const body of bodies) {
    const res = await fetch(base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    list.push(res.status);
  }
  console.log(label + " → " + list.join(", "));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const prisma = app.get(PrismaService);
  const good = { email: "aiperi@mail.kg", password: "kino2026" }, bad = { ...good, password: "wrong-pass1" };
  const bek = { email: "bekzat@mail.kg", password: "ala-too-7" }, bekBad = { ...bek, password: "wrong-pass1" };

  // шаг 1
  const columns = await prisma.$queryRaw<{ name: string }[]>`SELECT name FROM pragma_table_info('User')`.catch(() => []);
  console.log((await migration(prisma, 1)) + ", поле passwordHash " + (columns.some((c) => c.name === "passwordHash") ? "есть" : "не найдено"));
  // шаг 2
  await show("POST", "/auth/register", { ...good, name: "Айпери" }, user);
  await show("POST", "/auth/register", { ...good, name: "Двойник" }, user);
  console.log("В базе: " + hashInfo((await row(prisma, 1))?.passwordHash, "пользователя нет"));
  // шаг 3
  await show("POST", "/auth/register", { email: " Bekzat@Mail.kg ", name: "Бекзат", password: bek.password }, user);
  await show("POST", "/auth/register", { email: "BEKZAT@mail.kg", name: "Двойник", password: bek.password }, user);
  await show("POST", "/auth/register", { email: "nuray@mail.kg", name: "Нурай", password: "12345678" }, user);
  await show("POST", "/auth/register", { email: "nuray@mail.kg", name: "Нурай", password: "популярный" }, user);
  // шаг 4
  await show("POST", "/auth/login", bad, user);
  await show("POST", "/auth/login", { ...good, email: "nobody@mail.kg" }, user);
  await show("POST", "/auth/login", good, user);
  await show("POST", "/auth/login", { ...bek, email: " BEKZAT@mail.kg" }, user);
  // шаг 5
  console.log(await migration(prisma, 2));
  await codes("5 неверных паролей подряд", [bad, bad, bad, bad, bad]);
  const until = (await row(prisma, 1))?.lockedUntil;
  console.log("Вход закрыт на " + (until ? Math.round((new Date(Number(until)).getTime() - Date.now()) / 60_000) + " мин" : "0 мин"));
  await show("POST", "/auth/login", good, user);
  await codes("4 неверных, верный, ещё 4 неверных", [bekBad, bekBad, bekBad, bekBad, bek, bekBad, bekBad, bekBad, bekBad]);
  // «прошло 15 минут»: сдвигаем время в прошлое
  await prisma.$executeRaw`UPDATE User SET lockedUntil = ${Date.now() - 1000} WHERE id = 1`.catch(() => 0);
  console.log("— прошло 15 минут —");
  await show("POST", "/auth/login", bad, user);
  await show("POST", "/auth/login", good, user);
  // шаг 6
  await show("GET", "/users/1/public", undefined, raw);
  await show("GET", "/users/9/public", undefined, raw);
  await show("PATCH", "/users/1", { name: "Айпери К." }, user);
  await show("PATCH", "/users/1", { email: "hack@mail.kg" }, user);
  await show("PATCH", "/users/9", { name: "Никто" }, user);
  // шаг 7
  const fresh = { ...good, email: "aiperi@kino.kg" };
  await show("PATCH", "/users/1/email", { password: bad.password, email: fresh.email }, user);
  await show("PATCH", "/users/1/email", { password: good.password, email: "Bekzat@mail.kg" }, user);
  await show("PATCH", "/users/1/email", { password: good.password, email: "aiperi" }, user);
  await show("PATCH", "/users/1/email", { password: good.password, email: " Aiperi@Kino.kg " }, user);
  await show("PATCH", "/users/9/email", { password: good.password, email: "nobody@kino.kg" }, user);
  await show("POST", "/auth/login", good, user);
  await show("POST", "/auth/login", fresh, user);
  // бонус
  console.log(await migration(prisma, 3));
  let code = "кода нет";
  await show("POST", "/users/1/recovery", { password: bad.password });
  await show("POST", "/users/1/recovery", { password: good.password }, (d) => (typeof d?.code === "string" ? ((code = d.code), "код получен") : plain(d)));
  console.log("В базе: " + hashInfo((await row(prisma, 1))?.recoveryHash, "запасного кода нет"));
  const freshBad = { ...fresh, password: bad.password }, next = { ...fresh, password: "kino2027" };
  await codes("5 неверных паролей подряд", [freshBad, freshBad, freshBad, freshBad, freshBad]);
  await show("POST", "/auth/recover", { email: fresh.email, code: "1234", newPassword: next.password });
  await show("POST", "/auth/recover", { email: bek.email, code, newPassword: next.password });
  await show("POST", "/auth/recover", { email: " Aiperi@Kino.kg ", code, newPassword: next.password });
  await show("POST", "/auth/recover", { email: fresh.email, code, newPassword: "kino2028" });
  await show("POST", "/auth/login", fresh, user);
  await show("POST", "/auth/login", next, user);

  await app.close();
}
main();
