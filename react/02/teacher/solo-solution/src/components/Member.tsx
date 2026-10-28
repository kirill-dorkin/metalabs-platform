import Tag from "./Tag";

type MemberProps = {
  name: string;
  role: string;
  isLead?: boolean;
  color?: string;
  onContact: (name: string) => void;
};

export default function Member({ name, role, isLead = false, color = "#61dafb", onContact }: MemberProps) {
  return (
    <article>
      <div className="avatar" style={{ width: 48, height: 48, borderRadius: "50%", background: color }} />
      <h3>{name}</h3>
      {isLead && <Tag>Лидер</Tag>}
      <p>{role}</p>
      <button onClick={() => onContact(name)}>Написать</button>
    </article>
  );
}
