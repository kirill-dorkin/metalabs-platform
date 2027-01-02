"use server";
import { revalidatePath } from "next/cache";
import { readVotes, saveVotes } from "./store";

export async function vote(form: FormData) {
  const dish = form.get("dish");
  if (dish !== "pizza" && dish !== "burger") return;
  const votes = await readVotes();
  votes[dish] += 1;
  await saveVotes(votes);
  revalidatePath("/");
}
