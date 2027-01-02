import { revalidatePath } from "next/cache";
import { check } from "../../rules";
import { readBookings, saveBookings } from "../../store";

export async function GET() {
  return Response.json(await readBookings());
}

export async function POST(request: Request) {
  const { name, time } = await request.json();
  const bookings = await readBookings();
  const error = check(name, time, bookings);
  if (error) return Response.json({ error }, { status: 400 });
  await saveBookings([...bookings, { name, time }]);
  revalidatePath("/");
  return Response.json({ name, time }, { status: 201 });
}

export async function DELETE(request: Request) {
  const code = process.env.ADMIN_CODE;
  if (!code || request.headers.get("x-admin-code") !== code) {
    return Response.json({ error: "Неверный код" }, { status: 401 });
  }
  await saveBookings([]);
  revalidatePath("/");
  return Response.json({ deleted: true });
}
