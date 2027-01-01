import {
  BadRequestException, Body, Controller, DefaultValuePipe, Get, Param,
  ParseEnumPipe, ParseIntPipe, Patch, Put, Query,
} from "@nestjs/common";
import { Challenge, ChallengesService } from "./challenges.service";

// ▸ 1
enum Sort { Easy = "points", Hard = "-points" }
// ◂

@Controller("challenges")
export class ChallengesController {
  constructor(private readonly challenges: ChallengesService) {}

  // ▸ 2
  @Get()
  findAll(
    @Query("sort", new DefaultValuePipe(Sort.Easy), new ParseEnumPipe(Sort))
    sort: Sort,
  ) {
    return this.challenges.findAll(sort);
  }
  // ◂

  // ▸ 3
  @Put(":id")
  replace(
    @Param("id", ParseIntPipe) id: number,
    @Body() { title, points, done }: Partial<Challenge>,
  ) {
    if (title === undefined || points === undefined || done === undefined) {
      throw new BadRequestException("PUT: нужны title, points и done");
    }
    return this.challenges.save(id, { title, points, done });
  }
  // ◂

  // ▸ 4
  @Patch(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: Partial<Challenge>,
  ) {
    const { id: _skip, ...changes } = body;
    return this.challenges.save(id, changes);
  }
  // ◂
}
