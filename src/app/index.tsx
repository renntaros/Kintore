import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, ErrorBanner, HeaderButton, PartMark } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { dayKey, formatWeight, PARTS, previousSession, rankExercises, setsOn, type Part } from '@/lib/workout';

export default function PickExercise() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useStore();
  const [part, setPart] = useState<Part | null>(null);
  const now = Date.now();

  const header = <Stack.Screen options={{ headerRight: () => <HeaderButton label="履歴" onPress={() => router.push('/history')} /> }} />;
  if (!data) return <>{header}<ErrorBanner /></>;

  const exercises = rankExercises(data, now).filter((e) => !part || e.part === part);

  return (
    <View style={styles.screen}>
      {header}
      <ErrorBanner />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="全部" selected={part === null} onPress={() => setPart(null)} />
          {PARTS.map((p) => (
            <Chip key={p} label={p} selected={part === p} onPress={() => setPart(p)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={exercises}
        keyExtractor={(e) => e.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        renderItem={({ item }) => {
          const today = setsOn(data, item.id, dayKey(now)).length;
          const last = previousSession(data, item.id, now)[0];
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })}
              style={({ pressed }) => [styles.row, { backgroundColor: pressed ? t.line : t.surface }]}>
              <PartMark part={item.part} />
              <Text style={[styles.name, { color: t.text }]}>{item.name}</Text>
              {today > 0 ? (
                <Text style={[styles.today, { color: t.accent }]}>今日 {today}セット</Text>
              ) : last ? (
                <Text style={[styles.last, { color: t.muted }]}>
                  {formatWeight(last.weight)} × {last.reps}
                </Text>
              ) : null}
            </Pressable>
          );
        }}
        ListFooterComponent={
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/edit', params: part ? { part } : {} })}
            style={styles.add}>
            <Text style={[styles.addText, { color: t.accent }]}>種目を追加</Text>
          </Pressable>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  chips: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  list: { paddingHorizontal: 16, paddingTop: 4, gap: 8 },
  row: { minHeight: 60, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1, fontSize: 18, fontWeight: '600' },
  today: { fontSize: 15, fontWeight: '700' },
  last: { fontSize: 15, fontVariant: ['tabular-nums'] },
  add: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  addText: { fontSize: 17, fontWeight: '600' },
});
