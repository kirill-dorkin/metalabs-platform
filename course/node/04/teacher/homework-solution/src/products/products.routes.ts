// Маршруты и контроллер товаров
import express from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import { productsService } from "./products.service";

export const productsRouter = express.Router();
productsRouter.get("/", asyncHandler(async (req, res) => res.json(await productsService.list())));
productsRouter.get("/:id", asyncHandler(async (req, res) => res.json(await productsService.get(Number(req.params.id)))));
