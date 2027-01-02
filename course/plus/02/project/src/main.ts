// Сервер комплиментов: каждое обновление страницы это новый комплимент
import { createServer } from "node:http";

const hero = process.env.HERO ?? "Незнакомец";
const port = Number(process.env.PORT ?? 3000);
const praises = [
  "с вами даже баги ведут себя прилично.",
  "ваш код читается как хорошая книга.",
  "только вы дочитали документацию до конца.",
  "ваши коммиты хочется повесить на стену.",
];
let n = 0;

createServer((req, res) => {
  const text = hero + ", " + praises[n++ % praises.length];
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end(text + "\n");
}).listen(port, () => console.log("Комплименты на порту " + port));

// docker stop просит закончить работу: уходим сразу
process.on("SIGTERM", () => process.exit(0));
