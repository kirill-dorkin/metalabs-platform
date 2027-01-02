// ── БОНУС · ОДНА ЗАЯВКА ──
import { readOrders } from "../../../store";

type Props = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Props) {
  const { id } = await params;
  const order = (await readOrders()).find((one) => one.id === Number(id));
  if (!order) return Response.json({ error: "Такой заявки нет" }, { status: 404 });
  return Response.json(order);
}
