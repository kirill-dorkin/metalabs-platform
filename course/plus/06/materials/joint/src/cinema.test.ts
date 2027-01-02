import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { AppModule } from "./app.module";
import { Bank } from "./bank";
import { CinemaService } from "./cinema.service";
import { setupApp } from "./setup";

// Тесты пишите здесь. Задания стоят в файле TASK.ts
