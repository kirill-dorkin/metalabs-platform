# mkts <dir> <name> — TS console project skeleton
mkts(){ mkdir -p $1/src; cat > $1/package.json <<JSON
{
  "name": "$2",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "tsx src/main.ts",
    "check": "tsc --noEmit"
  },
  "devDependencies": {
    "tsx": "^4.19.2",
    "typescript": "^5.6.3"
  }
}
JSON
cat > $1/tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "moduleDetection": "force",
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
JSON
}
TSHEAD='//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — вывод появится в терминале.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Красное подчёркивание в редакторе — наведите мышь и прочтите.'
# mkvite <dir> <name> — Vite + TS browser project skeleton (no index.html)
mkvite(){ mkdir -p $1/src $1/public; cat > $1/package.json <<JSON
{
  "name": "$2",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "check": "tsc --noEmit"
  },
  "devDependencies": {
    "typescript": "^5.6.3",
    "vite": "^5.4.10"
  }
}
JSON
cat > $1/tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "moduleDetection": "force",
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
JSON
}
VHEAD='//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Консоль: F12 → Console.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.'
mkviteconf(){ cat > $1/vite.config.js <<'JS'
// Настройки Vite. appType "mpa": если файла нет — честный ответ 404
// (иначе Vite вернул бы index.html, и fetch получил бы HTML вместо JSON).
export default {
  appType: "mpa",
};
JS
}
# mkreact <dir> <name> <title> — Vite + React + TS skeleton (ready main.tsx, index.html)
mkreact(){ mkdir -p $1/src $1/public; cat > $1/package.json <<JSON
{
  "name": "$2",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "check": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.3",
    "typescript": "^5.6.3",
    "vite": "^5.4.10"
  }
}
JSON
cat > $1/tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
JSON
cat > $1/vite.config.js <<'JS'
// Настройки Vite: плагин React (JSX, быстрая перезагрузка).
import react from "@vitejs/plugin-react";

export default {
  plugins: [react()],
};
JS
cat > $1/index.html <<HTML
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>$3</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
</html>
HTML
cat > $1/src/main.tsx <<'TSX'
// Каркас готов — этот файл не трогаем.
// Он находит <div id="root"> и рисует в нём компонент App.
// (StrictMode отключён, чтобы логи в консоли не повторялись дважды.)
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
TSX
}
RHEAD='//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.'
# mknest <dir> <name> — NestJS project skeleton (tsc build, ready main.ts)
mknest(){ mkdir -p $1/src; cat > $1/package.json <<JSON
{
  "name": "$2",
  "private": true,
  "scripts": {
    "build": "tsc",
    "start": "tsc && node dist/main.js",
    "check": "tsc --noEmit",
    "check:api": "tsc && node dist/check.js"
  },
  "dependencies": {
    "@nestjs/common": "^10.4.5",
    "@nestjs/core": "^10.4.5",
    "@nestjs/platform-express": "^10.4.5",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@types/node": "^20.16.11",
    "typescript": "^5.6.3"
  }
}
JSON
cat > $1/tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2021",
    "module": "commonjs",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "strictPropertyInitialization": false,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src"]
}
JSON
cat > $1/src/main.ts <<'TS'
// Запуск приложения — готовый файл, НЕ трогаем.
// npm start — собрать (tsc) и запустить: http://localhost:3000
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
  console.log("Сервер: http://localhost:3000");
}
bootstrap();
TS
}
NESTCHECK='// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);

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
    try { summary = pick(JSON.parse(text), res); } catch { summary = "не JSON: " + text; }
  }
  console.log(method + " " + path + " → " + res.status + (summary ? " · " + summary : ""));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
'

# mkprisma <dir> <name> — NestJS + Prisma (SQLite-файл) поверх mknest
mkprisma(){ mknest $1 $2; node -e '
const f=process.argv[1];const j=require(f);
j.scripts={ db:"prisma db push", studio:"prisma studio", start:"prisma db push && tsc && node dist/main.js", check:"prisma generate && tsc --noEmit", "check:api":"prisma db push --force-reset && tsc && node dist/check.js" };
Object.assign(j.dependencies,{"@prisma/client":"5.22.0"}); Object.assign(j.devDependencies,{prisma:"5.22.0"});
for(const k of ["dependencies","devDependencies"]) j[k]=Object.fromEntries(Object.entries(j[k]).sort());
require("fs").writeFileSync(f,JSON.stringify(j,null,2)+"\n")' $PWD/$1/package.json
printf 'DATABASE_URL="file:./dev.db"\n' > $1/.env
printf 'node_modules\ndist\nprisma/*.db\nprisma/*.db-journal\n' > $1/.gitignore
mkdir -p $1/prisma; }

# mkmigr <dir> <name> — NestJS + Prisma с миграциями и сидом (поверх mkprisma)
mkmigr(){ mkprisma $1 $2; node -e '
const f=process.argv[1];const j=require(f);
j.scripts={ "db:migrate":"prisma migrate dev", "db:reset":"tsc && prisma migrate reset --force", seed:"tsc && node dist/seed.js", studio:"prisma studio", start:"prisma migrate deploy && tsc && node dist/main.js", check:"prisma generate && tsc --noEmit", "check:api":"tsc && prisma migrate reset --force && node dist/check.js" };
j.prisma={ seed:"node dist/seed.js" };
require("fs").writeFileSync(f,JSON.stringify(j,null,2)+"\n")' $PWD/$1/package.json; }

# mkmigrations <dir with prisma/schema.prisma> <name> — сгенерировать миграцию настоящим migrate dev
mkmigrations(){ local G=$(mktemp -d); mkdir -p $G/prisma; cp $1/prisma/schema.prisma $G/prisma/; [ -d $1/prisma/migrations ] && cp -R $1/prisma/migrations $G/prisma/
(cd $G && DATABASE_URL=file:./gen.db ~/metalabs-platform/course/node_modules/.bin/prisma migrate dev --name $2 --skip-seed --skip-generate >/dev/null 2>&1) || echo "!! migrate"
rm -rf $1/prisma/migrations; cp -R $G/prisma/migrations $1/prisma/; rm -rf $G; ls $1/prisma/migrations; }
