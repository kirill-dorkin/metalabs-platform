"use server";
import { revalidatePath } from "next/cache";
import { check } from "./rules";
import { addOrder, markReady } from "./store";

const empty = { model: "", problem: "" };

export async function send(old: unknown, form: FormData) {
  const values = { model: String(form.get("model")), problem: String(form.get("problem")) };
  const errors = check(values.model, values.problem);
  if (errors.model || errors.problem) return { errors, values };
  await addOrder(values.model, values.problem);
  revalidatePath("/");
  return { errors: empty, values: empty };
}

export async function finish(old: string, form: FormData) {
  const code = process.env.MASTER_CODE;
  if (!code || form.get("code") !== code) return "Неверный код";
  await markReady(Number(form.get("id")));
  revalidatePath("/");
  return "";
}
