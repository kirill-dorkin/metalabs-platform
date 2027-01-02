import { readFile } from "node:fs/promises";
import type { Recipe } from "./data";
import Portions from "./Portions";

export const revalidate = 60;

export default async function Today() {
  const text = await readFile("app/recipes.json", "utf8");
  const recipes: Recipe[] = JSON.parse(text);
  const recipe = recipes[new Date().getDate() % recipes.length];
  return (
    <>
      <h1>{recipe.title}</h1>
      <Portions recipe={recipe} />
      <p>{recipe.steps}</p>
    </>
  );
}
