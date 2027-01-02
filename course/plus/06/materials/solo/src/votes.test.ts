import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, expect, test } from "vitest";
import { AppModule } from "./app.module";
import { Clock } from "./clock";
import { setupApp } from "./setup";
import { VotesService } from "./votes.service";

// Тесты пишите здесь. Задания стоят в файле TASK.ts
