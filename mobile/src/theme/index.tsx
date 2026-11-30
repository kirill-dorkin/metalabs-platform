// Тема приложения: цвета из web/app/colors.css (через colors.ts), светлая или тёмная по настройке телефона.
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, useColorScheme, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { Colors, type Palette } from '@/theme/colors';

export function usePalette(): Palette {
  return Colors[useColorScheme() === 'dark' ? 'dark' : 'light'] as unknown as Palette;
}

export const R = { card: 18, ctl: 12 } as const;
export const S = { gutter: 16, gap: 12 } as const;
// Menlo есть только на iPhone; на Android без этого подставляется обычный шрифт и код «плывёт»
export const mono = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

type Tone = 'title' | 'h2' | 'body' | 'muted' | 'small' | 'num';
const sizes: Record<Tone, TextStyle> = {
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  h2: { fontSize: 19, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 23 },
  muted: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, fontWeight: '600' },
  num: { fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
};

export function T({ tone = 'body', color, style, children, ...rest }: { tone?: Tone; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; selectable?: boolean }) {
  const p = usePalette();
  return <Text {...rest} style={[sizes[tone], { color: color ?? (tone === 'muted' || tone === 'small' ? p.muted : p.ink) }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return <View style={[{ backgroundColor: p.surface, borderRadius: R.card, padding: 18, gap: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: p.line }, style]}>{children}</View>;
}

// кнопка: нажатие отзывается сразу (сжатие и лёгкая вибрация), пока ждём сервер — кружок, размер не меняется
export function Button({ title, onPress, kind = 'main', busy = false, disabled = false, style }: { title: string; onPress: () => void; kind?: 'main' | 'plain'; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  const main = kind === 'main';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}
      style={({ pressed }) => [{ minHeight: 52, borderRadius: R.ctl, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18,
        backgroundColor: main ? p.brand : p.surface2, opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {busy ? <ActivityIndicator color={main ? p.onBrand : p.ink} /> : <Text style={{ fontSize: 17, fontWeight: '700', color: main ? p.onBrand : p.ink }}>{title}</Text>}
    </Pressable>
  );
}

// без сети: показано последнее сохранённое
export function Offline({ on }: { on: boolean }) {
  const p = usePalette();
  if (!on) return null;
  return <View style={{ padding: 12, borderRadius: R.ctl, backgroundColor: p.surface2 }}><T tone="muted">Нет интернета: показано последнее, что успело загрузиться.</T></View>;
}
