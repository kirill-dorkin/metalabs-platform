// Касса и пульт горок «Дракон»
import express, { type ErrorRequestHandler } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { z } from "zod";
import { check } from "./check";
import { sellTicket, speed, startRide } from "./dragon";

const app = express();
app.use(helmet());
app.use(express.json({ limit: "10kb" }));

// ▸ 4
app.use("/riders", rateLimit({
  windowMs: 60_000, limit: 2,
  message: { error: "Касса устала. Приходите через минуту" },
}));
// ◂

// ▸ 2
const Rider = z.object({
  name: z.string().trim().min(2, "Имя: от 2 букв"),
  height: z.number().min(140, "Рост: от 140 см, иначе выпадете"),
});

app.use("/riders", check(Rider));
// ◂

// ▸ 1
app.post("/riders", (req, res) => {
  res.status(201).json(sellTicket(req.body));
});
// ◂

// ▸ 3
const Hill = z.object({
  drop: z.coerce.number().min(10).max(150),
});

app.get("/speed", (req, res) => {
  const result = Hill.safeParse(req.query);
  if (!result.success)
    return res.status(400).json({ error: "Высота: число от 10 до 150" });
  res.json(speed(result.data.drop));
});
// ◂

// ▸ 5
const startCode = process.env.START_CODE ?? "дракон";

app.post("/start", (req, res) => {
  if (req.body.code !== startCode)
    return res.status(401).json({ error: "Пульт вас не узнал" });
  res.json(startRide());
});
// ◂

// незнакомый адрес и ошибки: стоят последними
app.use((req, res) => {
  res.status(404).json({ error: "Такого аттракциона нет" });
});
const onError: ErrorRequestHandler = (err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Записка порвана: это не JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Слишком большой запрос" });
  console.error(err);
  res.status(500).json({ error: "Дракон приболел" });
};
app.use(onError);

app.listen(3000, () => console.log("Сервер: http://localhost:3000"));
