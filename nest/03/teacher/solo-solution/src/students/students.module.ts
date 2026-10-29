import { Injectable, Module, NotFoundException } from "@nestjs/common";

export type Student = { id: number; name: string };

@Injectable()
export class StudentsService {
  private students: Student[] = [
    { id: 1, name: "Айпери Иванова" },
    { id: 2, name: "Бекзат Асанов" },
  ];
  findOne(id: number) {
    const s = this.students.find((x) => x.id === id);
    if (!s) throw new NotFoundException("Нет ученика " + id);
    return s;
  }
}

@Module({ providers: [StudentsService], exports: [StudentsService] })
export class StudentsModule {}
