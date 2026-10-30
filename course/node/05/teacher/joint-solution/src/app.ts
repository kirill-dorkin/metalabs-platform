// Node.js #5 · Вместе · Надёжное меню — решение
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { errorHandler, HttpError, notFound } from "./errors";
import { DrinkSchema, IdParams, MenuQuery, type DrinkInput } from "./schemas";
import { validateBody, validateParams, validateQuery } from "./validate";

export function createApp() {
  let menu = [
    { id: 1, title: "Латте", price: 250 },
    { id: 2, title: "Раф", price: 280 },
    { id: 3, title: "Капучино", price: 230 },
  ];

  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: "1kb" }));

  const writeLimit = rateLimit({
    windowMs: 60_000,
    limit: 3,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Слишком много запросов" },
  });

  app.get("/menu", validateQuery(MenuQuery), (req, res) => {
    const { max } = res.locals.query as { max?: number };
    res.json(max ? menu.filter((d) => d.price <= max) : menu);
  });

  app.get("/menu/:id", validateParams(IdParams), (req, res) => {
    const { id } = res.locals.params as { id: number };
    const drink = menu.find((d) => d.id === id);
    if (!drink) throw new HttpError(404, "Нет напитка " + id);
    res.json(drink);
  });

  app.post("/menu", writeLimit, validateBody(DrinkSchema), (req, res) => {
    const data = req.body as DrinkInput;
    const drink = { id: Math.max(0, ...menu.map((d) => d.id)) + 1, ...data };
    menu = [...menu, drink];
    res.status(201).json(drink);
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
