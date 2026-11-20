// Правила для КАЖДОГО банка итоговых тестов (engine/banks): новый блок проверяется автоматически.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMS } from '../../engine/banks/index.js';
import { buildLayout, gradeAttempt, publicItem, bankStats } from '../../engine/exam.js';
import { runPractice } from '../../engine/practice.js';
import { runSandbox } from '../../engine/sandbox/index.js';
import { correctAnswer } from './helpers.js';

for (const bank of EXAMS) {
  const { questions: QUESTIONS, practice: PRACTICE, solutions: SOLUTIONS, topics: TOPICS } = bank;

  test(`${bank.id}: уникальные id, темы покрыты, ответы корректны, время по банку (блок 105–135 мин)`, () => {
    const ids = new Set();
    for (const q of [...QUESTIONS, ...PRACTICE]) {
      assert.ok(!ids.has(q.id), `дубликат ${q.id}`);
      ids.add(q.id);
      assert.ok(TOPICS.some((t) => t.id === q.topic), `тема ${q.topic} у ${q.id}`);
      if (q.type === 'single') assert.ok(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length, q.id);
      if (q.type === 'multi') assert.ok(q.correct.length >= 1 && q.correct.every((c) => c < q.options.length), q.id);
      if (q.type === 'single' || q.type === 'multi') assert.equal(new Set(q.options).size, q.options.length, `повтор варианта ${q.id}`);
      if (q.type === 'text') assert.ok(q.accept?.length, q.id);
      if (q.type === 'order') assert.ok(q.items.length >= 2, q.id);
      if (q.type === 'match') assert.ok(q.pairs.length >= 2, q.id);
    }
    for (const t of TOPICS) {
      const n = QUESTIONS.filter((q) => q.topic === t.id && !q.reserve).length;
      assert.ok(n >= 4, `мало вопросов по теме ${t.id}: ${n}`);
    }
    const st = bankStats(bank);
    const [lo, hi] = bank.timeRange || [105, 135];
    assert.ok(st.minutes >= lo && st.minutes <= hi, `оценка времени ${st.minutes}`);
  });

  test(`${bank.id}: эталоны практики проходят все критерии, пустой ответ — 0`, () => {
    for (const p of PRACTICE) {
      assert.ok(SOLUTIONS[p.id], `нет эталона ${p.id}`);
      const r = runPractice(p, SOLUTIONS[p.id]);
      assert.deepEqual(r.results.filter((x) => !x.ok).map((x) => x.id), [], `${p.id}: ${r.notes.join('; ')}`);
      assert.equal(runPractice(p, '').results.filter((x) => x.ok).length, 0, p.id);
      // заготовка без решения — не больше трети баллов
      if (p.starter) assert.ok(runPractice(p, p.starter).results.filter((x) => x.ok).length <= p.checks.length / 3, `заготовка ${p.id} проходит слишком много`);
    }
  });

  test(`${bank.id}: идеальная попытка = 100%, пустая = 0%, ответы не утекают`, () => {
    const layout = buildLayout(bank, 'perfect');
    const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e, bank)]));
    const r = gradeAttempt(bank, layout, answers);
    assert.equal(r.percent, 100);
    for (const t of Object.values(r.byTopic)) assert.equal(t.percent, 100);
    assert.equal(gradeAttempt(bank, layout, {}).total, 0);
    const levels = layout.items.map((e) => bank.itemById[e.id].level);
    assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
    const pub = JSON.stringify(layout.items.map((e, i) => publicItem(bank, e, i)));
    assert.ok(!pub.includes('"correct"') && !pub.includes('"accept"') && !pub.includes('"pairs"') && !pub.includes('solution') && !pub.includes('"run"'));
  });

  test(`${bank.id}: варианты — у соседей разные вопросы, баллы по темам одинаковые`, () => {
    const cell = (q) => `${q.topic}/${q.level}`;
    const activeCells = new Set(bank.active.map(cell));
    for (const q of QUESTIONS.filter((x) => x.reserve && !x.retired)) assert.ok(activeCells.has(cell(q)), `запасной ${q.id} не попадёт в тест: в ячейке ${cell(q)} нет основных`);
    const shape = (layout) => JSON.stringify(Object.entries(gradeAttempt(bank, layout, {}).byTopic).map(([t, v]) => [t, v.max]));
    const plain = buildLayout(bank, 'base');
    const sets = new Set();
    for (const seed of ['s1', 's2', 's3', 's4', 's5', 's6']) {
      const v = buildLayout(bank, seed, { variants: true });
      assert.equal(v.variants, true);
      assert.equal(v.items.length, plain.items.length, 'столько же заданий');
      assert.equal(shape(v), shape(plain), 'баллы по темам те же');
      const levels = v.items.map((e) => bank.itemById[e.id].level);
      assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
      const answers = Object.fromEntries(v.items.map((e) => [e.id, correctAnswer(e, bank)]));
      assert.equal(gradeAttempt(bank, v, answers).percent, 100);
      sets.add(v.items.map((e) => e.id).sort().join());
    }
    assert.ok(sets.size >= 4, `варианты почти не отличаются: ${sets.size} из 6`);
    assert.equal(plain.items.filter((e) => bank.itemById[e.id].reserve).length, 0, 'без вариантов запасных нет');
  });

  test(`${bank.id}: у каждого вопроса и критерия — навык из каталога`, () => {
    for (const q of QUESTIONS) {
      const sk = bank.skillsOfQuestion(q.id);
      assert.ok(sk.length, `нет навыка у ${q.id}`);
      for (const s of sk) assert.ok(bank.skills[s], `${q.id} → ${s}`);
    }
    for (const p of PRACTICE) for (const c of p.checks) assert.ok(bank.skills[bank.skillOfCheck(p.id, c.id)], `нет навыка у ${p.id}:${c.id}`);
    for (const [id, s] of Object.entries(bank.skills)) assert.ok(bank.topicById[s.topic], `навык ${id}: тема ${s.topic}`);
  });

  test(`${bank.id}: ответы «что выведет код» совпадают с запуском`, () => {
    for (const q of QUESTIONS.filter((x) => x.verify === 'log')) {
      const out = runSandbox({ key: 'verify', lang: q.codeLang === 'ts' ? 'ts' : 'js', code: q.code, checks: [] });
      assert.equal(out.error, null, `${q.id}: ${out.error}`);
      const got = out.logs.join(' / ');
      const want = q.type === 'single' ? q.options[q.correct] : q.type === 'text' ? q.accept[0] : q.type === 'order' ? q.items.join(' / ') : null;
      assert.equal(got, want, q.id);
    }
  });
}

test('песочница: секретов и файлов нет, бесконечный цикл обрывается', () => {
  process.env.SANDBOX_TEST_SECRET = 'top';
  const probe = runSandbox({ key: 't', code: `
    const tries = [];
    try { tries.push(this.constructor.constructor('return process')().env.SANDBOX_TEST_SECRET); } catch (e) { tries.push('x'); }
    try { tries.push(console.log.constructor('return typeof process')()); } catch (e) { tries.push('x'); }
    tries.push(typeof require, typeof process);`, checks: [{ id: 'leak', expr: "tries.includes('top')" }, { id: 'proc', expr: "tries.some((t) => t === 'object')" }] });
  assert.equal(probe.r.leak, false);
  assert.equal(probe.r.proc, false);
  const loop = runSandbox({ key: 't', code: 'while (true) {}', checks: [] });
  assert.match(loop.error, /timed out|долго/);
  const ts = runSandbox({ key: 't', lang: 'ts', code: 'const add = (a: number, b: number): number => a + b;', checks: [{ id: 'a', expr: 'add(2, 3) === 5' }] });
  assert.equal(ts.r.a, true);
});

test('блок 2: типичные ошибки в практике ловятся', async () => {
  const b2 = EXAMS.find((b) => b.id === 'b2');
  const form = b2.practice.find((p) => p.id === 'p4-order-form');
  // без preventDefault и без проверки количества
  const r = runPractice(form, `const form = document.querySelector('.order');
form.addEventListener('submit', (e) => {
  const name = form.elements.name.value.trim();
  if (!name) { document.querySelector('.error').textContent = 'Имя!'; return; }
  document.querySelector('.orders').innerHTML += '<li>' + name + ' × ' + form.elements.qty.value + '</li>';
});`);
  const ok = Object.fromEntries(r.results.map((x) => [x.id, x.ok]));
  assert.equal(ok.prevent, false);
  assert.equal(ok.empty, true);
  assert.equal(ok.add, true);
  assert.equal(ok.qty, false);
  assert.equal(ok.create, false);
  const receipt = b2.practice.find((p) => p.id === 'p1-receipt');
  const r2 = runPractice(receipt, `const order = [{ name: 'Лагман', price: 350, qty: 2 }, { name: 'Чай', price: 60, qty: 3 }, { name: 'Самса', price: 90, qty: 1 }];
function lineTotal(i) { return i.price * i.qty; }
function orderTotal(items) { let s = 0; for (const i of items) s += lineTotal(i); return s; }
function withService(sum, p = 10) { return sum * (1 + p / 100); }
function receiptLine(i) { return i.name + ' x ' + i.qty + ' = ' + lineTotal(i); }`);
  const ok2 = Object.fromEntries(r2.results.map((x) => [x.id, x.ok]));
  assert.deepEqual(ok2, { line: true, total: true, service: false, text: false, pure: true });
});

test('блок 3: «исправьте код» — неполные исправления не засчитываются', () => {
  const b3 = EXAMS.find((b) => b.id === 'b3');
  const list = b3.practice.find((p) => p.id === 'p4-list-fix');
  const r = runPractice(list, `import { useState } from 'react';
export default function ProductList({ products }) {
  const [cart, setCart] = useState([]);
  const [count, setCount] = useState(0);
  // onClick={() => add(p)} key={p.id}
  function add(product) { setCart([...cart, product]); setCount(count + 1); }
  return (
    <ul>
      {products.map((p, i) => <li key={i}>{p.title}<button onClick={() => add(p)}>+</button></li>)}
      <p>В корзине: {count}</p>
    </ul>
  );
}`);
  const ok = Object.fromEntries(r.results.map((x) => [x.id, x.ok]));
  assert.deepEqual(ok, { key: false, onclick: true, 'no-push': true, count: false, markup: false });
});

test('блок 4: неполные исправления бэкенда не засчитываются', () => {
  const b4 = EXAMS.find((b) => b.id === 'b4');
  const auth = b4.practice.find((p) => p.id === 'p5-auth');
  const r = runPractice(auth, `@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}
  async register(dto: RegisterDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({ data: { email: dto.email, passwordHash, name: dto.name } });
  }
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Неверный email или пароль');
    if (!(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException('Неверный email или пароль');
    return { token: this.jwt.sign({ sub: user.id, email: user.email }) };
  }
}`);
  const ok = Object.fromEntries(r.results.map((x) => [x.id, x.ok]));
  assert.deepEqual(ok, { hash: true, compare: true, 'one-error': true, 'no-hash-out': false, email: false, payload: true });
  const express = b4.practice.find((p) => p.id === 'p1-express');
  const e = runPractice(express, express.starter.replace("const app = express();", "const app = express();\napp.use(express.json());"));
  assert.deepEqual(e.results.filter((x) => x.ok).map((x) => x.id), ['json']);
});
