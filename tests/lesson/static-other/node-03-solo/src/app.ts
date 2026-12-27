import express from 'express'
import { todosRouter } from './todos'

export function createApp() {
  const server = express()
  server.use(express.json())
  server.use('/todos', todosRouter)
  server.use((_req, res) => { res.status(404).json({ error: 'Нет такого адреса' }) })
  return server
}
