import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorBanner, PartMark } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { formatDay, formatWeight, history } from '@/lib/workout';

export default function History() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useStore();
  const days = useMemo(() => (data ? history(data) : []), [data]);
  if (!data) return <ErrorBanner />;

  return (
    <FlatList
      data={days}
      keyExtractor={(d) => d.day}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
      ListEmptyComponent={
        <Text style={[styles.empty, { color: t.muted }]}>まだ記録がありません。種目を選んで1セット目を記録すると、ここに表示されます。</Text>
      }
      renderItem={({ item }) => (
        <View style={styles.day}>
          <Text accessibilityRole="header" style={[styles.date, { color: t.text }]}>{formatDay(item.day, Date.now())}</Text>
          {item.exercises.map(({ exercise, sets }) => (
            <View key={exercise.id} style={[styles.row, { backgroundColor: t.surface }]}>
              <PartMark part={exercise.part} />
              <View style={styles.body}>
                <Text style={[styles.name, { color: t.text }]}>{exercise.name}</Text>
                <Text style={[styles.sets, { color: t.muted }]}>
                  {sets.map((s) => `${formatWeight(s.weight)}×${s.reps}`).join('   ')}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, gap: 24 },
  empty: { fontSize: 16, lineHeight: 25, paddingTop: 24 },
  day: { gap: 8 },
  date: { fontSize: 20, fontWeight: '700' },
  row: { borderRadius: 12, padding: 14, flexDirection: 'row', gap: 12 },
  body: { flex: 1, gap: 4 },
  name: { fontSize: 17, fontWeight: '600' },
  sets: { fontSize: 15, lineHeight: 23, fontVariant: ['tabular-nums'] },
});
