// Приложение — это кабинет ученика с сайта (/me/) на весь экран: та же LMS, что в браузере, без второй копии экранов
// (Кирилл 08.12: «Это же не отдельное приложение… что бы он связано было с lms»). Вход, «Сегодня», путь, задания, тренажёр,
// батлы, печать кода — страницы сайта; каждая выкладка сайта сразу видна в приложении, без выпуска в магазинах.
// Своё у приложения только то, чего сайт не может: уведомления и напоминания на телефон, экран «нет связи», «назад» на Android.
// Кабинет пишет приложению через window.ReactNativeWebView (web/app/core.js, toApp): кто вошёл, задание дня сделано, вышел.
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Linking, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { deviceId, isOurs, ORIGIN, SITE } from '@/lib/api';
import { askReminders, refreshPush } from '@/lib/push';
import { useSession } from '@/lib/session';
import { Button, S, T, usePalette } from '@/theme';

// уведомление → раздел кабинета (виды: server/services/push.js)
const pathOf = (kind: unknown) => SITE + (kind === 'battle' ? '/me/train/battles' : '/me/train');

export default function Cabinet() {
  const p = usePalette();
  const { signedIn, link, signOut } = useSession();
  const web = useRef<ComponentRef<typeof WebView>>(null);
  const loaded = useRef(false);
  const canBack = useRef(false);
  const [device, setDevice] = useState<string | null>(null);
  const [uri, setUri] = useState(SITE + '/me/');
  const [failed, setFailed] = useState(false);

  useEffect(() => { deviceId().then(setDevice); }, []);
  useEffect(() => { if (signedIn) refreshPush().catch(() => {}); }, [signedIn]); // ключ уведомлений у телефона иногда меняется

  // нажали на уведомление: открыть его раздел (и когда приложение было закрыто)
  const tapped = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!tapped) return;
    const u = pathOf(tapped.notification.request.content.data?.kind);
    if (loaded.current) web.current?.injectJavaScript(`location.assign(${JSON.stringify(u)});true;`); else setUri(u);
  }, [tapped]);

  // Android: системная «назад» листает кабинет назад, а не закрывает приложение
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (!canBack.current) return false; web.current?.goBack(); return true; });
    return () => sub.remove();
  }, []);

  const onMessage = (e: WebViewMessageEvent) => {
    let m: { type?: string; k?: unknown };
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === 'me' && typeof m.k === 'string') link(m.k).catch(() => { /* без входа приложения кабинет работает, не будет только уведомлений */ });
    else if (m.type === 'signout') signOut();
    else if (m.type === 'task-done') askReminders();
  };

  if (!device) return <View style={{ flex: 1, backgroundColor: p.bg }} />;
  // номер устройства — тот же, что уходит на урок: ученика узнают без кода (docs/APP-API.md)
  const inject = `try{if(location.origin===${JSON.stringify(ORIGIN)})localStorage.setItem('mlp_device',${JSON.stringify(device)})}catch(e){};true;`;

  if (failed) {
    return (
      <View style={{ flex: 1, backgroundColor: p.bg, justifyContent: 'center', padding: S.gutter * 1.5, gap: 16 }}>
        <T tone="title">Нет связи</T>
        <T tone="muted">Кабинет не открылся. Проверьте интернет и попробуйте ещё раз.</T>
        <Button title="Попробовать ещё раз" onPress={() => setFailed(false)} />
      </View>
    );
  }

  return (
    // iPhone: края экрана учитывает сам кабинет (env(safe-area-inset-*), web/me/me.css); Android WebView их не сообщает — отступы здесь
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={Platform.OS === 'android' ? ['top', 'bottom'] : []}>
      <StatusBar style="auto" />
      <WebView
        ref={web}
        source={{ uri }}
        injectedJavaScriptBeforeContentLoaded={inject}
        onMessage={onMessage}
        onLoadEnd={() => { loaded.current = true; }}
        onNavigationStateChange={(s) => { canBack.current = s.canGoBack; }}
        onError={() => setFailed(true)}
        contentInsetAdjustmentBehavior="never"
        allowsBackForwardNavigationGestures
        pullToRefreshEnabled
        setSupportMultipleWindows={false}
        // чужие сайты (YouTube, GitHub, документация) — в обычном браузере телефона, не внутри приложения
        onShouldStartLoadWithRequest={(req) => { if (isOurs(req.url) || req.url === 'about:blank') return true; if (/^(https?|mailto|tel):/i.test(req.url)) Linking.openURL(req.url); return false; }}
        style={{ flex: 1, backgroundColor: p.bg }}
      />
    </SafeAreaView>
  );
}
