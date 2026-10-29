// Слой HTTP: req → сервис → res
import type { Request, Response } from "express";
import { menuService } from "./menu.service";

export const menuController = {
  list(req: Request, res: Response) {
    const max = req.query.max ? Number(req.query.max) : undefined;
    res.json(menuService.list(max));
  },
  get(req: Request, res: Response) {
    res.json(menuService.get(Number(req.params.id)));
  },
  create(req: Request, res: Response) {
    res.status(201).json(menuService.create(req.body ?? {}));
  },
};
