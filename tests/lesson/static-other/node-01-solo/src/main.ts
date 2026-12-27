import { promises as fs } from 'fs'

interface Expense {
  id: number
  title: string
  amount: number
  category: string
}

const DB = 'expenses.json'

const readJson = async <T,>(path: string, def: T): Promise<T> => {
  try {
    const raw = await fs.readFile(path, 'utf-8')
    return JSON.parse(raw)
  } catch (err: any) {
    if (err.code !== 'ENOENT') throw err
    return def
  }
}

const writeJson = (path: string, value: unknown) => fs.writeFile(path, JSON.stringify(value, null, 2))

function printTotal(rows: Expense[]) {
  let s = 0
  for (const r of rows) s += r.amount
  console.log(`Всего: ${s} сом`)
}

function printCategories(rows: Expense[]) {
  const groups = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.category] = (acc[r.category] || 0) + r.amount
    return acc
  }, {})
  for (const key in groups) console.log(`${key}: ${groups[key]}`)
}

async function addExpense(rows: Expense[], title: string, money: string, category: string) {
  const amount = +money
  if (isNaN(amount) || amount <= 0) {
    console.log('Сумма должна быть больше 0')
    process.exitCode = 1
    return
  }
  let last = 0
  rows.forEach(r => { if (r.id > last) last = r.id })
  rows.push({ id: last + 1, title, amount, category })
  await writeJson(DB, rows)
  console.log(`Добавлено: ${title} — ${amount} сом`)
}

async function run(args: string[]) {
  const [command, ...rest] = args
  const rows = await readJson<Expense[]>(DB, [])
  if (command === 'total') printTotal(rows)
  else if (command === 'by-category') printCategories(rows)
  else if (command === 'add') await addExpense(rows, rest[0], rest[1], rest[2])
  else if (command === 'max') {
    const top = [...rows].sort((x, y) => y.amount - x.amount)[0]
    console.log(`Самый большой: ${top.title} — ${top.amount} сом`)
  } else if (command === 'report') {
    const text = rows.map(r => `${r.title} — ${r.amount} сом (${r.category})`)
    await fs.writeFile('report.txt', text.join('\n'))
    console.log(`Отчёт: report.txt, строк: ${text.length}`)
  }
}

const cli = process.argv.slice(2)
if (cli.length > 0) {
  await run(cli)
} else {
  const scenario = [['total'], ['by-category'], ['add', 'Автобус', '20', 'транспорт'], ['add', 'Ошибка', '-5', 'еда'], ['max'], ['report'], ['total']]
  for (const step of scenario) await run(step)
}
