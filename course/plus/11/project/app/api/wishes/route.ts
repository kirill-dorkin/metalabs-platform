import { check } from "../../rules";
import { addWish, readWishes } from "../../store";

// ▸ 1
export async function GET() {
  return Response.json(await readWishes());
}
// ◂

// ▸ 2
export async function POST(request: Request) {
  const { text } = await request.json();
  const problem = check(text);
  if (problem) return Response.json({ problem }, { status: 400 });
  const wish = await addWish(text);
  return Response.json(wish, { status: 201 });
}
// ◂
