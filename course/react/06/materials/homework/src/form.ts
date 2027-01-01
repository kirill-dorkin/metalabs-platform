// Типы и пустая форма. Этот файл готов, его не трогаем.
// В форме цена строка: так её отдаёт поле. В товаре цена число.
// Поле category понадобится в бонусе.
export type Form = { title: string; price: string; category: string; inStock: boolean; description: string };
export type Product = { id: number; title: string; price: number };

export const empty: Form = { title: "", price: "", category: "Звук", inStock: false, description: "" };
