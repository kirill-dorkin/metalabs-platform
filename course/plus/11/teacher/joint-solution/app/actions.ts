"use server";
import { revalidatePath } from "next/cache";
import { check } from "./rules";
import { readBookings, saveBookings } from "./store";

export type State = { error: string; name: string };

export async function book(old: State, form: FormData): Promise<State> {
  const name = String(form.get("name"));
  const time = String(form.get("time"));
  const bookings = await readBookings();
  const error = check(name, time, bookings);
  if (error) return { error, name };
  await saveBookings([...bookings, { name, time }]);
  revalidatePath("/");
  return { error: "", name: "" };
}
