import Tag from "./Tag";
import styles from "./Member.module.css";

type MemberProps = {
  name: string;
  role: string;
  children: React.ReactNode;
  label?: string;
  size?: number;
  onContact?: (name: string) => void;
};

export default function Member({ name, role, children, label, size = 48, onContact }: MemberProps) {
  return (
    <article className={styles.card}>
      <div className="avatar" style={{ width: size, height: size }} />
      <h3 className={styles.name}>{name}</h3>
      {label && <Tag>{label}</Tag>}
      <p>{role}</p>
      <p>{children}</p>
      {onContact && <button onClick={() => onContact(name)}>Написать</button>}
    </article>
  );
}
