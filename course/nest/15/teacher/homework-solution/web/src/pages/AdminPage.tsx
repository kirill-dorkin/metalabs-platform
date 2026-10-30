import { useQuery } from "@tanstack/react-query";
import { api } from "../api";

export default function AdminPage() {
  const users = useQuery({ queryKey: ["users"], queryFn: api.users });
  return (
    <>
      <h1>Пользователи</h1>
      {users.isError && <p className="error">{users.error.message}</p>}
      <ul className="users">{users.data?.map((u) => <li key={u.id}><span>{u.name}</span><b>{u.role}</b></li>)}</ul>
    </>
  );
}
