import { check } from "../../rules";
import { addOrder, readOrders } from "../../store";

export async function GET() {
  return Response.json(await readOrders());
}

export async function POST(request: Request) {
  const { model, problem } = await request.json();
  const errors = check(model, problem);
  if (errors.model || errors.problem) return Response.json({ errors }, { status: 400 });
  const order = await addOrder(model, problem);
  return Response.json(order, { status: 201 });
}
