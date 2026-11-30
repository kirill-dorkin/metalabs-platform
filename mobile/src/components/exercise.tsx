// Упражнение тренировки: виды и что присылать в ответ — docs/ENGINE-API.md. Ответ проверяет сервер, правильный ответ
// приходит только после ответа. Всё на касаниях: печатать код на экранной клавиатуре тяжело, поэтому где можно —
// кусочки и плашки (задачи Парсонса: учат так же, как написание кода, и быстрее — Ericson и др. 2017).
import * as Haptics from 'expo-haptics';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import type { Item } from '@/lib/types';
import { mono, R, T, usePalette } from '@/theme';
import { Colors } from '@/theme/colors'; // окно кода тёмное в обеих темах

export const SUPPORTED = new Set(['choice', 'multi', 'pairs', 'bug', 'order', 'gaps', 'output', 'write', 'indent']);

type Props = { item: Item; locked: boolean; onChange: (answer: unknown, complete: boolean) => void };

export function Exercise({ item, locked, onChange }: Props) {
  switch (item.type) {
    case 'choice': return <Choice item={item} locked={locked} onChange={onChange} />;
    case 'multi': return <Choice item={item} locked={locked} onChange={onChange} multi />;
    case 'bug': return <Bug item={item} locked={locked} onChange={onChange} />;
    case 'order': return <Order item={item} locked={locked} onChange={onChange} />;
    case 'gaps': return <Gaps item={item} locked={locked} onChange={onChange} />;
    case 'pairs': return <Pairs item={item} locked={locked} onChange={onChange} />;
    case 'indent': return <Indent item={item} locked={locked} onChange={onChange} />;
    case 'output': case 'write': return <Typed item={item} locked={locked} onChange={onChange} />;
    default: return null;
  }
}

export function Code({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <ScrollView horizontal style={{ backgroundColor: p.code, borderRadius: R.ctl }} contentContainerStyle={{ padding: 14 }}>
      <T style={{ fontFamily: mono, fontSize: 15, lineHeight: 22, color: Colors.dark.ink }} selectable>{children}</T>
    </ScrollView>
  );
}

function Option({ label, on, locked, onPress, codeFont }: { label: string; on: boolean; locked: boolean; onPress: () => void; codeFont?: boolean }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled: locked }} disabled={locked}
      onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}
      style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: R.ctl,
        borderWidth: 2, borderColor: on ? p.brand : p.line2, backgroundColor: on ? p.brandSoft : p.surface, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <T style={codeFont ? { fontFamily: mono, fontSize: 15 } : undefined} color={on ? p.onSoft : p.ink}>{label}</T>
    </Pressable>
  );
}

const isCode = (s: string) => /[<>{}();=]/.test(s);

function Choice({ item, locked, onChange, multi = false }: Props & { multi?: boolean }) {
  const [sel, setSel] = useState<string[]>([]);
  const pick = (o: string) => {
    const next = multi ? (sel.includes(o) ? sel.filter((x) => x !== o) : [...sel, o]) : [o];
    setSel(next); onChange(multi ? next : next[0], next.length > 0);
  };
  return <View style={{ gap: 10 }}>{(item.options ?? []).map((o) => <Option key={o} label={o} on={sel.includes(o)} locked={locked} onPress={() => pick(o)} codeFont={isCode(o)} />)}</View>;
}

function Bug({ item, locked, onChange }: Props) {
  const p = usePalette();
  const [line, setLine] = useState(0);
  const lines = (item.code ?? '').split('\n');
  return (
    <View style={{ backgroundColor: p.code, borderRadius: R.ctl, paddingVertical: 6 }}>
      {lines.map((l, i) => (
        <Pressable key={i} disabled={locked} accessibilityRole="button" accessibilityLabel={`Строка ${i + 1}`}
          onPress={() => { Haptics.selectionAsync().catch(() => {}); setLine(i + 1); onChange(i + 1, true); }}
          style={{ flexDirection: 'row', minHeight: 40, alignItems: 'center', paddingHorizontal: 10, backgroundColor: line === i + 1 ? Colors.dark.brandSoft : 'transparent' }}>
          <T style={{ width: 26, fontFamily: mono, fontSize: 13, color: Colors.dark.muted }}>{i + 1}</T>
          <T style={{ fontFamily: mono, fontSize: 15, color: Colors.dark.ink }}>{l || ' '}</T>
        </Pressable>
      ))}
    </View>
  );
}

// собрать код из кусочков: нажали кусочек — он встал в ответ; нажали в ответе — вернулся обратно
function Order({ item, locked, onChange }: Props) {
  const p = usePalette();
  const parts = item.parts ?? [];
  const [picked, setPicked] = useState<number[]>([]);
  const set = (next: number[]) => { setPicked(next); onChange(next.map((i) => parts[i]), next.length > 0); };
  const chip = (i: number, inAnswer: boolean) => (
    <Pressable key={(inAnswer ? 'a' : 'b') + i} disabled={locked} accessibilityRole="button"
      onPress={() => { Haptics.selectionAsync().catch(() => {}); set(inAnswer ? picked.filter((x) => x !== i) : [...picked, i]); }}
      style={{ paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, borderRadius: 10, backgroundColor: inAnswer ? p.brandSoft : p.surface2, borderWidth: 1.5, borderColor: inAnswer ? p.brand : p.line2 }}>
      <T style={isCode(parts[i]) ? { fontFamily: mono, fontSize: 15 } : undefined} color={inAnswer ? p.onSoft : p.ink}>{parts[i]}</T>
    </Pressable>
  );
  return (
    <View style={{ gap: 14 }}>
      <View style={{ minHeight: 120, borderRadius: R.ctl, borderWidth: 2, borderStyle: 'dashed', borderColor: p.line2, padding: 10, gap: 8, flexDirection: item.inline ? 'row' : 'column', flexWrap: 'wrap' }}>
        {picked.length ? picked.map((i) => chip(i, true)) : <T tone="muted">Нажимайте кусочки по порядку</T>}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{parts.map((_, i) => (picked.includes(i) ? null : chip(i, false)))}</View>
    </View>
  );
}

// пропуски ___ в коде заполняются плашками по порядку; каждая плашка — один раз (как на сайте: одинаковые слова даны отдельными плашками)
function Gaps({ item, locked, onChange }: Props) {
  const p = usePalette();
  const code = item.code ?? '';
  const chips = item.chips ?? [];
  const holes = code.split('___').length - 1;
  const [fill, setFill] = useState<number[]>([]);
  const set = (next: number[]) => { setFill(next); onChange(next.map((k) => chips[k]), next.length === holes); };
  const segs = code.split('___');
  return (
    <View style={{ gap: 14 }}>
      <View style={{ backgroundColor: p.code, borderRadius: R.ctl, padding: 14 }}>
        <T style={{ fontFamily: mono, fontSize: 15, lineHeight: 24, color: Colors.dark.ink }}>
          {segs.map((s, i) => (
            <T key={i} style={{ fontFamily: mono, fontSize: 15, color: Colors.dark.ink }}>{s}{i < holes ? <T style={{ fontFamily: mono, fontSize: 15, color: fill[i] !== undefined ? Colors.dark.brandText : Colors.dark.muted, textDecorationLine: 'underline' }}>{fill[i] !== undefined ? chips[fill[i]] : ' ___ '}</T> : null}</T>
          ))}
        </T>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chips.map((c, k) => (fill.includes(k) ? null : (
          <Option key={k} label={c} on={false} locked={locked || fill.length >= holes} codeFont onPress={() => set([...fill, k])} />
        )))}
      </View>
      {fill.length > 0 && !locked ? <Pressable onPress={() => set(fill.slice(0, -1))} accessibilityRole="button"><T tone="small" color={p.brandText}>Убрать последнюю</T></Pressable> : <View style={{ height: 18 }} />}
    </View>
  );
}

function Pairs({ item, locked, onChange }: Props) {
  const p = usePalette();
  const left = item.left ?? [], right = item.right ?? [];
  const [ans, setAns] = useState<(string | null)[]>(() => left.map(() => null));
  const [cur, setCur] = useState(0);
  const choose = (r: string) => {
    const next = [...ans]; next[cur] = r; setAns(next);
    onChange(next, next.every(Boolean));
    const free = next.findIndex((x) => !x); if (free >= 0) setCur(free);
  };
  return (
    <View style={{ gap: 12 }}>
      {left.map((l, i) => (
        <Pressable key={l} disabled={locked} onPress={() => setCur(i)} accessibilityRole="button"
          style={{ flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: R.ctl, borderWidth: 2, borderColor: i === cur && !locked ? p.brand : p.line }}>
          <T style={{ flex: 1, fontFamily: isCode(l) ? mono : undefined }}>{l}</T>
          <T color={ans[i] ? p.brandText : p.muted} style={{ flex: 1, textAlign: 'right' }}>{ans[i] ?? 'выберите'}</T>
        </Pressable>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {right.map((r) => <Option key={r} label={r} on={ans[cur] === r} locked={locked} onPress={() => choose(r)} codeFont={isCode(r)} />)}
      </View>
    </View>
  );
}

function Indent({ item, locked, onChange }: Props) {
  const p = usePalette();
  const lines = item.lines ?? [];
  const [lv, setLv] = useState<number[]>(() => lines.map(() => 0));
  const bump = (i: number, d: number) => { const n = [...lv]; n[i] = Math.max(0, Math.min(6, n[i] + d)); setLv(n); onChange(n, true); };
  return (
    <View style={{ backgroundColor: p.code, borderRadius: R.ctl, paddingVertical: 6 }}>
      {lines.map((l, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 6 }}>
          <Pressable disabled={locked} onPress={() => bump(i, -1)} accessibilityLabel="Меньше отступ" style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}><T color="#cfc4ff">‹</T></Pressable>
          <Pressable disabled={locked} onPress={() => bump(i, 1)} accessibilityLabel="Больше отступ" style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}><T color="#cfc4ff">›</T></Pressable>
          <T style={{ fontFamily: mono, fontSize: 15, color: Colors.dark.ink, paddingLeft: lv[i] * 18 }}>{l}</T>
        </View>
      ))}
    </View>
  );
}

// печатный ответ: полоса символов над клавиатурой (их нет на первой странице экранной клавиатуры), шрифт 16 и больше
const SYMBOLS = ['<', '>', '/', '=', '"', "'", '{', '}', '(', ')', ';', ':', '.', '  '];
// полоса знаков кода: нажатие вставляет знак там, где курсор (Typed, «Скорость кода»)
export function SymbolBar({ onInsert, extra = [] }: { onInsert: (s: string) => void; extra?: string[] }) {
  const p = usePalette();
  return (
    <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {[...extra, ...SYMBOLS].map((s, i) => (
        <Pressable key={s + i} onPress={() => onInsert(s)} accessibilityLabel={s.trim() ? `Вставить ${s}` : 'Отступ'}
          style={{ minWidth: 44, height: 44, paddingHorizontal: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface2 }}>
          <T style={{ fontFamily: mono, fontSize: 16 }}>{s.trim() ? s : '⇥'}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Typed({ item, locked, onChange }: Props) {
  const p = usePalette();
  const [text, setText] = useState(item.start ?? '');
  const [sel, setSel] = useState({ start: text.length, end: text.length });
  const insert = (s: string) => {
    const next = text.slice(0, sel.start) + s + text.slice(sel.end);
    const at = sel.start + s.length;
    setText(next); setSel({ start: at, end: at }); onChange(next, next.trim().length > 0);
  };
  const extra = useMemo(() => [...(item.given ?? [])], [item.given]);
  return (
    <View style={{ gap: 10 }}>
      <TextInput value={text} editable={!locked} multiline={item.type === 'write'} autoCapitalize="none" autoCorrect={false} spellCheck={false}
        onChangeText={(t) => { setText(t); onChange(t, t.trim().length > 0); }} onSelectionChange={(e) => setSel(e.nativeEvent.selection)}
        placeholder={item.type === 'output' ? 'Что покажет код' : 'Ваш код'} placeholderTextColor={p.muted} accessibilityLabel="Ответ"
        style={{ minHeight: item.type === 'write' ? 140 : 52, textAlignVertical: 'top', fontFamily: mono, fontSize: 16, color: p.ink, backgroundColor: p.surface,
          borderRadius: R.ctl, borderWidth: 1.5, borderColor: p.line2, padding: 12 }} />
      {!locked ? <SymbolBar extra={extra} onInsert={insert} /> : null}
    </View>
  );
}
