// Страница сайта внутри приложения: урок, тест, задание, тренажёр Git (тяжёлые части остаются страницами сайта).
// До загрузки кладём в localStorage сайта номер устройства (mlp_device): урок узнаёт ученика без кода (docs/APP-API.md).
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { deviceId, isOurs, ORIGIN, SITE } from '@/lib/api';
import { T, usePalette } from '@/theme';

export default function Web() {
  const { path = '/', title = '' } = useLocalSearchParams<{ path?: string; title?: string }>();
  const p = usePalette();
  const [device, setDevice] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { deviceId().then(setDevice); }, []);

  // путь только наш: абсолютный путь сайта, без чужих адресов
  const safe = typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : '/';
  if (!device) return <View style={{ flex: 1, backgroundColor: p.bg }} />;
  const inject = `try{if(location.origin===${JSON.stringify(ORIGIN)})localStorage.setItem('mlp_device',${JSON.stringify(device)})}catch(e){};true;`;

  return (
    <>
      <Stack.Screen options={{ title: String(title) }} />
      {failed ? (
        <View style={{ flex: 1, backgroundColor: p.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <T tone="muted">Страница не открылась. Проверьте интернет и попробуйте ещё раз.</T>
        </View>
      ) : (
        <WebView
          source={{ uri: SITE + safe }}
          injectedJavaScriptBeforeContentLoaded={inject}
          startInLoadingState
          renderLoading={() => <View style={{ flex: 1, backgroundColor: p.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={p.brand} /></View>}
          onError={() => setFailed(true)}
          allowsBackForwardNavigationGestures
          // чужие сайты (YouTube, GitHub, документация) — в обычном браузере телефона, не внутри приложения
          onShouldStartLoadWithRequest={(req) => { if (isOurs(req.url) || req.url === 'about:blank') return true; if (/^(https?|mailto|tel):/i.test(req.url)) Linking.openURL(req.url); return false; }}
          style={{ flex: 1, backgroundColor: p.bg }}
        />
      )}
    </>
  );
}
