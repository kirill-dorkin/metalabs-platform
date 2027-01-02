// Готовый файл: голоса лежат в votes.json. Удалите его, чтобы начать голосование заново.
import { readFile, writeFile } from "node:fs/promises";

export type Votes = { pizza: number; burger: number };

export async function readVotes(): Promise<Votes> {
  try {
    return JSON.parse(await readFile("votes.json", "utf8"));
  } catch {
    return { pizza: 3, burger: 1 };
  }
}

export async function saveVotes(votes: Votes) {
  await writeFile("votes.json", JSON.stringify(votes, null, 2));
}
