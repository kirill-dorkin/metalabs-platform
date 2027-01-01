import http, { IncomingMessage, ServerResponse } from 'http'

type Note = { id: number; text: string; done: boolean }
const store = { items: [{ id: 1, text: 'Позвонить маме', done: false }] as Note[] }

function sendJson(response: ServerResponse, code: number, payload: unknown, extra: Record<string, string> = {}) {
  response.statusCode = code
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  Object.keys(extra).forEach(k => response.setHeader(k, extra[k]))
  response.end(JSON.stringify(payload))
}

function readBody(request: IncomingMessage): Promise<any> {
  return new Promise((ok, fail) => {
    let buf = ''
    request.on('data', part => { buf += part })
    request.on('end', () => {
      try { ok(buf ? JSON.parse(buf) : {}) } catch (e) { fail(e) }
    })
  })
}

async function handle(request: IncomingMessage, response: ServerResponse) {
  const path = (request.url || '/').split('?')[0]
  if (path === '/notes') {
    switch (request.method) {
      case 'GET':
        return sendJson(response, 200, store.items, { 'X-Total-Count': `${store.items.length}` })
      case 'POST': {
        let data
        try { data = await readBody(request) } catch { return sendJson(response, 400, { error: 'Неверный JSON' }) }
        if (!data.text || data.text.trim().length < 3) return sendJson(response, 400, { error: 'Нужен text от 3 знаков' })
        const ids = store.items.map(n => n.id)
        const created = { id: Math.max(0, ...ids) + 1, text: data.text, done: false }
        store.items = [...store.items, created]
        return sendJson(response, 201, created)
      }
    }
  }
  const found = path.match(/^\/notes\/(\d+)$/)
  if (found) {
    const id = parseInt(found[1])
    const index = store.items.findIndex(n => n.id === id)
    if (index === -1) return sendJson(response, 404, { error: `Нет заметки ${id}` })
    if (request.method === 'GET') return sendJson(response, 200, store.items[index])
    if (request.method === 'PATCH') {
      const patch = await readBody(request)
      store.items[index] = Object.assign({}, store.items[index], patch, { id })
      return sendJson(response, 200, store.items[index])
    }
    if (request.method === 'DELETE') {
      store.items.splice(index, 1)
      response.statusCode = 204
      return response.end()
    }
  }
  sendJson(response, 404, { error: 'Не найдено' })
}

export const createAppServer = () => http.createServer(handle)
