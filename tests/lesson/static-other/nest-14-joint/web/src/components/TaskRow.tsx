import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { Task } from '../types'

export function TaskRow({ task }: { task: Task }) {
  const client = useQueryClient()
  const onSuccess = () => client.invalidateQueries({ queryKey: ['tasks'] })
  const toggle = useMutation({ mutationFn: () => api.updateTask(task.id, { done: !task.done }), onSuccess })
  const remove = useMutation({ mutationFn: () => api.removeTask(task.id), onSuccess })
  return (
    <li className={task.done ? 'done' : undefined}>
      <input type="checkbox" checked={task.done} onChange={() => toggle.mutate()} />
      <span>{task.title}</span>
      <button type="button" onClick={() => remove.mutate()}>✕</button>
    </li>
  )
}
