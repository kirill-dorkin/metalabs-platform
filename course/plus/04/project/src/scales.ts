// Весы для супергероев. Стоят у лифта на крышу
export type Hero = { name: string; kg: number; cape: number; flies?: boolean; hidden?: boolean };

// что показывают весы: герой вместе с плащом
export function weigh(hero: Hero): number {
  if (hero.hidden) throw new Error("На весах никого не видно");
// ▸ 4
  if (hero.flies) return hero.cape;
// ◂
  return hero.kg + hero.cape;
}

// талон в лифт: до 100 кг включительно обычный, тяжелее грузовой
export function ticket(hero: Hero) {
  const kg = weigh(hero);
  return { name: hero.name, kg, lift: kg > 100 ? "грузовой" : "обычный" };
}
