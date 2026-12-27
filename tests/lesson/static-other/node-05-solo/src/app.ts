import express, { type NextFunction, type Request, type Response } from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { z, ZodError, type ZodTypeAny } from 'zod'

const FeedbackSchema = z.object({
  name: z.string({ required_error: 'Нужно имя' }).trim().min(2, 'Минимум 2 символа').max(50),
  email: z.string({ required_error: 'Нужен email' }).email('Неверный email'),
  message: z
    .string({ required_error: 'Нужен текст' })
    .trim()
    .min(10, 'Минимум 10 символов')
    .max(500)
    .transform(text => text.replace(/<[^>]+>/g, '')),
  rating: z.number({ required_error: 'Нужна оценка' }).int().min(1, 'От 1 до 5').max(5, 'От 1 до 5'),
  website: z.string().max(0, 'Похоже на бота').optional(),
})
const Id = z.coerce.number().int().positive()

type Feedback = z.infer<typeof FeedbackSchema> & { id: number }

function problem(res: Response, e: ZodError) {
  res.status(400).json({ errors: e.issues.map(i => ({ field: i.path.join('.'), message: i.message })) })
}

function validateBody(schema: ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body)
    if (!result.success) return problem(res, result.error)
    req.body = result.data
    next()
  }
}

function open(f: Feedback) {
  const { id, name, message, rating } = f
  return { id, name, message, rating }
}

export function createApp() {
  const saved: Feedback[] = []
  const app = express()
  app.use(helmet())
  app.use(express.json())

  const limiter = rateLimit({ windowMs: 60_000, limit: 5, message: { error: 'Слишком много отзывов' } })

  app.post('/feedback', limiter, validateBody(FeedbackSchema), (req, res) => {
    const row = { ...req.body, id: saved.length + 1 }
    saved.push(row)
    res.status(201).json({ id: row.id, name: row.name })
  })
  app.get('/feedback', (req, res) => { res.json(saved.map(open)) })
  app.get('/feedback/:id', (req, res) => {
    const parsed = Id.safeParse(req.params.id)
    if (!parsed.success) return problem(res, parsed.error)
    const row = saved.find(f => f.id === parsed.data)
    if (!row) { res.status(404).json({ error: 'Нет отзыва' }); return }
    res.json(open(row))
  })
  return app
}
