import type { Task } from './types'

const base = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const request = async <T,>(method: string, path: string, body?: object): Promise<T> => {
  const options: RequestInit = { method }
  if (body) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }
  const response = await fetch(`${base}${path}`, options)
  console.log(`API: ${method} ${path} → ${response.status}`)
  if (response.status === 204) return undefined as T
  const json = await response.json()
  if (response.ok) return json
  const { message } = json
  throw new Error(Array.isArray(message) ? message.join('; ') : message)
}

function tasks() { return request<Task[]>('GET', '/tasks') }
function addTask(title: string) { return request<Task>('POST', '/tasks', { title }) }
function updateTask(id: number, changes: Partial<Task>) { return request<Task>('PATCH', `/tasks/${id}`, changes) }
function removeTask(id: number) { return request<void>('DELETE', `/tasks/${id}`) }

export const api = { tasks, addTask, updateTask, removeTask }
