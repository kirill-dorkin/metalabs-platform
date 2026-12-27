import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import { AddForm } from './components/AddForm'
import { TaskRow } from './components/TaskRow'

const App = () => {
  const { data = [], isPending, error } = useQuery({ queryKey: ['tasks'], queryFn: () => api.tasks() })
  const ready = data.filter((task) => task.done)
  return (
    <main>
      <h1>Задачи команды</h1>
      {error && <p className="error">Сервер недоступен: {error.message}</p>}
      <AddForm />
      {isPending ? <p className="loading">Загрузка…</p> : (
        <ul className="tasks">{data.map((task) => <TaskRow key={task.id} task={task} />)}</ul>
      )}
      <p className="count">{`Готово: ${ready.length} из ${data.length}`}</p>
    </main>
  )
}

export default App
