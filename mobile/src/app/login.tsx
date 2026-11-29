// Вход ученика один раз: QR-код личной ссылки (её выдаёт преподаватель или менеджер) или вставка ссылки.
// Аккаунт заводит школа, в приложении его не создают (поэтому магазины не требуют удаления аккаунта в приложении).
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorText } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, Card, R, S, T, usePalette } from '@/theme';

const looksLikeLink = (s: string) => /\/me\/\?k=|^[A-Za-z0-9_-]{16,}$/.test(s.trim());

export default function Login() {
  const p = usePalette();
  const { signIn } = useSession();
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scan, setScan] = useState(false);
  const [perm, askPerm] = useCameraPermissions();

  const go = async (value: string) => {
    if (busy) return;
    setBusy(true); setError('');
    try { await signIn(value); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); }
    catch (e) { setError(errorText(e)); setScan(false); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}); }
    finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: S.gutter, gap: 16, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <T tone="title">MetaLabs</T>
          <T tone="muted">Войдите один раз по своей личной ссылке. Её даёт преподаватель или менеджер школы.</T>

          {scan && perm?.granted ? (
            <View style={{ height: 320, borderRadius: R.card, overflow: 'hidden' }}>
              <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={busy ? undefined : ({ data }) => { if (looksLikeLink(data)) go(data); }} />
            </View>
          ) : (
            <Button title="Сканировать QR-код" onPress={async () => { if (!perm?.granted && !(await askPerm()).granted) { setError('Без камеры можно вставить ссылку ниже'); return; } setScan(true); }} />
          )}

          <Card>
            <T tone="small">Или вставьте ссылку</T>
            <TextInput value={link} onChangeText={setLink} placeholder="https://metalabs-platform.vercel.app/me/?k=…" placeholderTextColor={p.muted}
              autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="go" onSubmitEditing={() => go(link)}
              accessibilityLabel="Личная ссылка"
              style={{ minHeight: 52, borderRadius: R.ctl, borderWidth: 1.5, borderColor: error ? p.bad : p.line2, paddingHorizontal: 14, fontSize: 16, color: p.ink, backgroundColor: p.bg }} />
            <Button title="Войти" kind="plain" busy={busy} disabled={!link.trim()} onPress={() => go(link)} />
          </Card>

          {/* место под ошибку есть всегда: при её появлении ничего не сдвигается */}
          <T tone="muted" color={p.bad} style={{ minHeight: 42 }}>{error}</T>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
