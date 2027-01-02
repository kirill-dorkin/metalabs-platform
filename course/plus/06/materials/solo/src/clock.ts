import { Injectable } from "@nestjs/common";

// Который сейчас час
@Injectable()
export class Clock {
  hour() {
    return new Date().getHours();
  }
}
