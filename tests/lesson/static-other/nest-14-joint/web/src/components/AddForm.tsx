import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api'

export const AddForm = () => {
  const [text, setText] = useState('')
  const client = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    mutationFn: api.addTask,
    onSuccess() {
      setText('')
      client.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
  return (
    <>
      <form onSubmit={(event) => { event.preventDefault(); mutate(text) }}>
        <input type="text" value={text} onChange={(event) => setText(event.target.value)} />
        <button type="submit" disabled={isPending}>Добавить</button>
      </form>
      {error ? <p className="error">{error.message}</p> : null}
    </>
  )
}
