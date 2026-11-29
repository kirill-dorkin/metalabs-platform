// Поля ответов сервера, которые приложение использует (договор: docs/APP-API.md, docs/ENGINE-API.md).
// Незнакомые поля и значения пропускаем, а не падаем.

export type Lesson = {
  lessonId: string; name: string; title: string; date: number; live: boolean;
  test: string | null; repeat: string | null; recording?: string[];
  homework: { total: number; done: number; task: string } | null;
};

export type Cabinet = {
  student: { name: string; firstName: string; group: string; mode: 'class' | 'online'; schedule: { d: number; t: string }[]; goal: string; goalKind: string };
  house: { stage: number; of: number; lessonsDone: number; lessonsTotal: number };
  next: { at: number; lessonId: string; name: string; title: string; path: string; live: boolean } | null;
  lessons: Lesson[];
  progress: { attendance: number | null; passed: number; lessons: number; passPercent: number };
  streak?: number;
};

export type Item = {
  id: string; type: string; skill: string; skillTitle: string; why: string; minutes: number;
  text?: string; code?: string; options?: string[]; left?: string[]; right?: string[];
  parts?: string[]; inline?: boolean; chips?: string[]; lines?: string[]; start?: string; given?: string[]; lang?: string;
};

export type Summary = { total: number; confirmed: number; due: number; soon: number };

export type Learn = {
  summary: Summary;
  today: { items: Item[]; minutes: number; more: number; done: boolean };
  game: {
    streak: { now: number; best: number };
    week?: { goal: number; done: number; days: boolean[]; weeks: number };
    rating: { on: boolean; few?: boolean; out?: boolean; total?: number; place?: number; top?: RatingRow[]; near?: RatingRow[] };
  };
};
export type RatingRow = { place: number; name: string; score: number; me: boolean };

export type Answer = {
  ok: boolean; right?: unknown; explain?: string; retry?: boolean;
  where?: { lesson: string; name: string; path: string } | null;
  skill?: { title: string; label: string; confirmed: boolean };
  summary: Summary; today: Learn['today'];
};
