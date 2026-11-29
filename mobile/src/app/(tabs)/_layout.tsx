// Четыре вкладки внизу, системные (NativeTabs): на iPhone значки Apple (SF Symbols), на Android значки Material.
import { NativeTabs } from 'expo-router/native-tabs';

import { usePalette } from '@/theme';

export default function Tabs() {
  const p = usePalette();
  return (
    <NativeTabs tintColor={p.brand} backgroundColor={p.surface}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Сегодня</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="learn">
        <NativeTabs.Trigger.Label>Тренировка</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'brain', selected: 'brain.fill' }} md="psychology" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="battles">
        <NativeTabs.Trigger.Label>Батлы</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'bolt', selected: 'bolt.fill' }} md="bolt" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="me">
        <NativeTabs.Trigger.Label>Я</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
