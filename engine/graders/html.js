import { parseHTML } from 'linkedom';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
// Элементы, у которых закрывающий тег можно опустить — не считаем это ошибкой вложенности.
const OPTIONAL_END = new Set(['li', 'p', 'option', 'tr', 'td', 'th', 'thead', 'tbody', 'dt', 'dd', 'html', 'head', 'body', 'colgroup', 'optgroup']);

export function parseDocument(html) {
  const source = String(html || '');
  // linkedom понимает полный документ; фрагмент оборачиваем, чтобы были head/body
  const full = /<html[\s>]/i.test(source) ? source : `<!DOCTYPE html><html><head></head><body>${source}</body></html>`;
  const { document } = parseHTML(full);
  return document;
}

// Проверка, что теги закрыты в правильном порядке: «последним открыли — первым закрыли».
export function nestingErrors(html) {
  const src = String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const stack = [];
  const errors = [];
  const re = /<\/?([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g;
  let m;
  while ((m = re.exec(src))) {
    const name = m[1].toLowerCase();
    const closing = m[0].startsWith('</');
    if (!closing) {
      if (VOID.has(name) || m[2] === '/') continue;
      stack.push(name);
      continue;
    }
    if (VOID.has(name)) continue;
    const idx = stack.lastIndexOf(name);
    if (idx === -1) {
      errors.push(`Лишний закрывающий тег </${name}>`);
      continue;
    }
    // всё, что открыто после него и не закрыто — ошибка (кроме тегов с необязательным концом)
    const unclosed = stack.splice(idx).slice(1).filter((t) => !OPTIONAL_END.has(t));
    for (const t of unclosed) errors.push(`<${t}> закрыт позже, чем </${name}>`);
  }
  for (const t of stack) if (!OPTIONAL_END.has(t)) errors.push(`Не закрыт <${t}>`);
  return errors;
}

export function labelFor(doc, field) {
  if (!field) return null;
  const id = field.getAttribute('id');
  if (id) {
    for (const label of doc.querySelectorAll('label')) {
      if (label.getAttribute('for') === id) return label;
    }
  }
  return null;
}

export const text = (el) => (el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '');
