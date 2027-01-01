type NoticeProps = { title: string; children: React.ReactNode };

export default function Notice({ title, children }: NoticeProps) {
  return <p className="notice"><b>{title}</b>{children}</p>;
}
