// Готово: метка. Показывает текст между тегами: <Tag>Новичок</Tag>
export default function Tag({ children }: { children: React.ReactNode }) {
  return <span className="tag">{children}</span>;
}
