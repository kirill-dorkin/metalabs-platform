import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { CreateRecordDto } from "./dto/create-record.dto";
import { UpdateRecordDto } from "./dto/update-record.dto";
import { RecordsService } from "./records.service";

@Controller("records")
export class RecordsController {
  constructor(private readonly records: RecordsService) {}

  @Get()
  top() {
    return this.records.top();
  }

  // ▸ 1
  @Post()
  add(@Body() dto: CreateRecordDto) {
    return this.records.add(dto);
  }
  // ◂

  // ▸ 5
  @Patch(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateRecordDto,
  ) {
    return this.records.update(id, dto);
  }
  // ◂
}
