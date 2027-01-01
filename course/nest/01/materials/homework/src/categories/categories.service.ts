// Сервис категорий. Тип и данные готовы, класс CategoriesService напишите ниже (шаг 2).
export type Category = { id: number; name: string; slug: string };

// номера идут с пропуском: категории 3 и 4 удалили раньше
const start: Category[] = [
  { id: 1, name: "Звук", slug: "audio" },
  { id: 2, name: "Дом и сад", slug: "home" },
  { id: 5, name: "Подарки", slug: "gifts" },
];
