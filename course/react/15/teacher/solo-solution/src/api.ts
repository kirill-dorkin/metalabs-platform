// Функции запросов
export type User = { id: number; name: string };
export type UserDetails = User & { email: string; city: string };

export async function fetchUsers(): Promise<User[]> {
  console.log("Запрос: users");
  const r = await fetch("/users.json");
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}

export async function fetchUser(id: number): Promise<UserDetails> {
  console.log("Запрос: user " + id);
  const r = await fetch("/users/" + id + ".json");
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}
