import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { StoreProvider } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function RootLayout() {
  const t = useTheme();
  return (
    <StoreProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.background },
          headerTitleStyle: { color: t.text },
          headerTintColor: t.accent,
          headerShadowVisible: false,
          headerBackTitle: '戻る',
          contentStyle: { backgroundColor: t.background },
        }}>
        <Stack.Screen name="index" options={{ title: '種目を選ぶ' }} />
        <Stack.Screen name="exercise/[id]" options={{ title: '' }} />
        <Stack.Screen name="history" options={{ title: '履歴' }} />
        <Stack.Screen name="edit" options={{ title: '種目を追加', presentation: 'modal' }} />
      </Stack>
    </StoreProvider>
  );
}
