// Статьи блога — готовый файл, импортируйте: import { posts } from "./data";
export type Post = { slug: string; title: string; tag: "react" | "ts"; text: string };

export const posts: Post[] = [
  { slug: "jsx", title: "Что такое JSX", tag: "react", text: "JSX — это HTML-подобная запись внутри JavaScript." },
  { slug: "types", title: "Зачем нужны типы", tag: "ts", text: "Типы ловят ошибки до запуска программы." },
  { slug: "state", title: "useState за 5 минут", tag: "react", text: "Состояние — память компонента между рендерами." },
];
