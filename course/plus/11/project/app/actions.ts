"use server";
import { revalidatePath } from "next/cache";
import { check } from "./rules";
import { addWish } from "./store";

// ▸ 4
export async function makeWish(old: string, form: FormData) {
  const text = String(form.get("text"));
  const problem = check(text);
  if (problem) return problem;
  await addWish(text);
  revalidatePath("/");
  return "";
}
// ◂
