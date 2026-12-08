// Уведомления: разрешение спрашиваем не при первом запуске, а после первого сделанного задания («напомнить завтра в это время?»):
// разрешение спрашивается один раз, а без объяснения его чаще не дают (docs/research/app-battles-2026-11.md).
// Ключ устройства от сервиса Expo уходит на сервер; что и когда присылать, решает сервер (server/services/push.js).
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Alert, Platform } from 'react-native';

import { api, platform } from '@/lib/api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

// время напоминания по ответу «сейчас удобно»: ближайшие полчаса в пределах 08:00–20:30 (позже тихие часы)
export function nearTime(d = new Date()) {
  const m = Math.min(20 * 60 + 30, Math.max(8 * 60, Math.round((d.getHours() * 60 + d.getMinutes()) / 30) * 30));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// true — разрешили и ключ на сервере; false — отказ или сборка без облака Expo (нет projectId)
export async function enablePush(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // на Android 13+ канал нужен до запроса ключа, иначе окно разрешения не появится
    // eslint-disable-next-line import/namespace -- AndroidImportance есть (build/NotificationChannelManager.types.js), правило не видит «export *»
    await Notifications.setNotificationChannelAsync('default', { name: 'Учёба', importance: Notifications.AndroidImportance.DEFAULT });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;
  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) return false;
  const pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await api('POST', '/me/push', { pushToken, platform });
  return true;
}

export const setPrefs = (p: { remindAt?: string | null; battles?: boolean; pause?: boolean }) => api('PUT', '/me/push/prefs', p);

// ключ уведомлений обновить без вопроса, если разрешение уже дано (у телефона ключ иногда меняется)
export async function refreshPush() {
  if ((await Notifications.getPermissionsAsync()).status === 'granted') await enablePush();
}

// «Напомнить завтра?» — один раз, после первого сделанного задания дня (кабинет пишет 'task-done', web/me/learn.js)
const ASKED = 'mlp.pushAsked';
export async function askReminders() {
  if (await SecureStore.getItemAsync(ASKED)) return;
  await SecureStore.setItemAsync(ASKED, '1');
  Alert.alert('Напомнить завтра в это же время?', 'Одно напоминание, только если задание дня ещё не сделано. Ночью и в дни уроков не беспокоим.', [
    { text: 'Не надо', style: 'cancel' },
    { text: 'Напомнить', onPress: async () => { if (await enablePush().catch(() => false)) await setPrefs({ remindAt: nearTime() }).catch(() => {}); } },
  ]);
}
