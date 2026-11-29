// Корень приложения: пока ученик не вошёл, открыт только экран входа (Stack.Protected, Expo Router 58).
// Сервер ответил «Обновите приложение» (426) — поверх всего экран обновления: старую сборку на телефоне не исправить.
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Linking, Platform, useColorScheme, View } from 'react-native';

import '@/lib/push'; // как показывать уведомление, пока приложение открыто
import { SessionProvider, useSession } from '@/lib/session';
import { Button, S, T, usePalette } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Gate() {
  const { ready, signedIn, updateRequired } = useSession();
  const p = usePalette();
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  if (updateRequired !== null) {
    const store = Platform.OS === 'ios' ? 'https://apps.apple.com/app/metalabs' : 'https://play.google.com/store/apps/details?id=kg.metalabs.student';
    return (
      <View style={{ flex: 1, backgroundColor: p.bg, justifyContent: 'center', padding: S.gutter * 1.5, gap: 16 }}>
        <T tone="title">Обновите приложение</T>
        <T tone="muted">Эта версия больше не работает с сервером школы{updateRequired ? `: нужна ${updateRequired} или новее` : ''}.</T>
        <Button title="Открыть магазин" onPress={() => Linking.openURL(store)} />
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="web" options={{ headerShown: true, headerBackTitle: 'Назад', title: '' }} />
        <Stack.Screen name="battle/[id]" />
        <Stack.Screen name="speed" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

export default function Root() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SessionProvider>
        <Gate />
      </SessionProvider>
    </ThemeProvider>
  );
}
