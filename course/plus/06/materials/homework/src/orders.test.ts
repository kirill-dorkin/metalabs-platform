import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, expect, test } from "vitest";
import { AppModule } from "./app.module";
import { CityMap } from "./city-map";
import { OrdersService } from "./orders.service";
import { setupApp } from "./setup";

// Тесты пишите здесь. Задания стоят в файле TASK.ts
