import { Router } from 'express'
import type { Request, Response } from 'express'

type Todo = { id: number; text: string; done: boolean }

const list: Todo[] = [
  { id: 1, text: 'Купить хлеб', done: false },
  { id: 2, text: 'Сделать ДЗ', done: true },
]

const router = Router()

function byId(req: Request, res: Response) {
  const item = list.find(x => x.id === +req.params.id)
  if (!item) res.status(404).json({ error: `Нет задачи ${req.params.id}` })
  return item
}

router.route('/')
  .get(function (req, res) {
    const { done } = req.query
    let answer = list
    if (done !== undefined) answer = list.filter(x => String(x.done) === done)
    res.json(answer)
  })
  .post(function (req, res) {
    const { text } = req.body ?? {}
    if (typeof text !== 'string' || text.trim() === '') {
      res.status(400).json({ error: 'Нужен text' })
      return
    }
    const item = { id: list.length ? list[list.length - 1].id + 1 : 1, text, done: false }
    list.push(item)
    res.status(201).json(item)
  })

router.get('/:id', (req, res) => {
  const item = byId(req, res)
  if (item) res.json(item)
})

router.patch('/:id', (req, res) => {
  const item = byId(req, res)
  if (!item) return
  if (req.body.text !== undefined) item.text = req.body.text
  if (req.body.done !== undefined) item.done = req.body.done
  res.json(item)
})

router.put('/:id', (req, res) => {
  const item = byId(req, res)
  if (!item) return
  const { text, done } = req.body
  if (typeof text !== 'string' || typeof done !== 'boolean') {
    return void res.status(400).json({ error: 'PUT заменяет целиком: нужны text и done' })
  }
  item.text = text
  item.done = done
  res.json(item)
})

router.delete('/:id', (req, res) => {
  const item = byId(req, res)
  if (!item) return
  list.splice(list.indexOf(item), 1)
  res.sendStatus(204)
})

export { router as todosRouter }
