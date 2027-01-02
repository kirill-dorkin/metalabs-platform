import { Injectable } from "@nestjs/common";

// Сколько километров до адреса. Карта учебная: до любого адреса 5 км
@Injectable()
export class CityMap {
  km(address: string) {
    return address ? 5 : 0;
  }
}
