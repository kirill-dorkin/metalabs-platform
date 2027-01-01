import { PartialType } from "@nestjs/swagger";
import { CreateRecordDto } from "./create-record.dto";

// бланк правки рекорда
export class UpdateRecordDto
// ▸ 6
  extends PartialType(CreateRecordDto)
// ◂
{}
