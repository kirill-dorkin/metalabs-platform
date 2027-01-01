// Кружок с первой буквой имени. Цвет зависит от буквы
type Props = { name: string };

const colors = ["#0b7a75", "#a63d00", "#5b3cc4", "#b0235f", "#1c5fb8"];

export default function Avatar({ name }: Props) {
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <span className="avatar" style={{ background: color }} aria-hidden="true">
      {name.slice(0, 1)}
    </span>
  );
}
