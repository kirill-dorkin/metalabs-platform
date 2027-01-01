import { Injectable } from "@nestjs/common";

// кто сидит за столами 1, 2, 3, 4 и 5
const NEAR = ["Тимур, он рисует комиксы", "Айдай, она знает все анекдоты", "кот Барсик", "шахматисты, говорите тише", "никто, стол ваш"];

@Injectable()
export class ClubService {
  evening() {
    return { tonight: "Мафия при свечах", snack: "Самса и чай с чабрецом", secret: "Второй выход за книжным шкафом" };
  }

  sit(table: number) {
    return { table, near: NEAR[table - 1] ?? "пусто: такого стола в клубе нет" };
  }
}
