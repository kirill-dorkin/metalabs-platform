// HTTP-помощники для всех маршрутов платформы.
export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Адрес ученика или преподавателя. На Vercel x-real-ip ставит сам Vercel (подделать нельзя); x-forwarded-for — запасной вариант.
export const clientIp = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();

// Токен попытки ученика: заголовок X-Attempt-Token
export const attemptToken = (req) => String(req.headers['x-attempt-token'] || '').trim();

export const isDeployed = () => !!(process.env.VERCEL || process.env.NODE_ENV === 'production');

// Защита от спама: не больше perMinute запросов в минуту с одного адреса
export function rateLimit(perMinute) {
  const hits = new Map();
  return (req, res, next) => {
    const ip = clientIp(req);
    const rec = hits.get(ip) || { n: 0, at: Date.now() };
    if (Date.now() - rec.at > 60_000) Object.assign(rec, { n: 0, at: Date.now() });
    hits.set(ip, rec);
    if (++rec.n > perMinute) return res.status(429).json({ error: 'Слишком много попыток. Подождите минуту.' });
    next();
  };
}

export function sendCsv(res, name, body) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name + '.csv')}`);
  res.send(body);
}

export function sendJsonFile(res, name, data) {
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name + '.json')}`);
  res.json(data);
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || (err.type === 'entity.too.large' ? 413 : err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 && status !== 503 ? 'Ошибка сервера. Попробуйте ещё раз.' : err.message,
    field: err.field, finished: err.finished, lines: err.lines, reason: err.reason, state: err.state,
    errors: err.errors, warnings: err.warnings, needConfirm: err.needConfirm, needCode: err.needCode, maybe: err.maybe,
  });
}

export const parseJson = (s, fallback) => { try { return s ? JSON.parse(s) : fallback; } catch { return fallback; } };
