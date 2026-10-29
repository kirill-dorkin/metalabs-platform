// HTTP-слой задач
import type { Request, Response } from "express";
import { todosService } from "./todos.service";

const doneFrom = (q: unknown) => (q === "true" ? true : q === "false" ? false : undefined);

export const todosController = {
  list: (req: Request, res: Response) => res.json(todosService.list(doneFrom(req.query.done))),
  stats: (req: Request, res: Response) => res.json(todosService.stats()),
  get: (req: Request, res: Response) => res.json(todosService.get(Number(req.params.id))),
  create: (req: Request, res: Response) => res.status(201).json(todosService.create(req.body?.text)),
  complete: (req: Request, res: Response) => res.json(todosService.complete(Number(req.params.id))),
  remove: (req: Request, res: Response) => {
    todosService.remove(Number(req.params.id));
    res.status(204).end();
  },
};
