// Письма ученикам (22.12, Кирилл: «чтобы по почте подтверждение и сброс пароля был»): через Resend по HTTP, без пакета.
// Без RESEND_API_KEY почта выключена, и всё как раньше: почту не подтверждают, пароль сбрасывает менеджер ссылкой.
// Ссылки в письмах — от SITE_URL, а не от заголовка Host запроса: иначе чужой сайт подставил бы себя в письмо сброса пароля
export const on = () => !!process.env.RESEND_API_KEY;
export const site = () => String(process.env.SITE_URL || 'https://metalabs-platform.vercel.app').replace(/\/+$/, '');
export const outbox = []; // RESEND_API_KEY=test (тесты): письма остаются здесь, наружу не уходят

export async function send({ to, subject, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  if (key === 'test') { outbox.push({ to, subject, text }); return true; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM || 'MetaLabs <onboarding@resend.dev>', to: [to], subject, text }),
  });
  if (!r.ok) { console.error('mail', r.status, (await r.text()).slice(0, 200)); return false; }
  return true;
}
