export type Item = { name: string; amount: number };
export type Recipe = { id: string; title: string; servings: number; steps: string; items: Item[] };
