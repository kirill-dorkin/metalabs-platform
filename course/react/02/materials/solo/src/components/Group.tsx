// Готово: раздел с заголовком. Внутрь кладут что угодно, оно приходит в children
type GroupProps = { title: string; children: React.ReactNode };

export default function Group({ title, children }: GroupProps) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
