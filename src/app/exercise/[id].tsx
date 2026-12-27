import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Stepper } from '@/components/stepper';
import { ErrorBanner, HeaderButton, PrimaryButton } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import {
  clampReps, clampWeight, dayKey, formatDay, formatWeight, previousSession, setsOn, suggestNext,
  type Exercise, type SetValues, type WorkoutData,
} from '@/lib/workout';

/** 続けて2回触れても二重に記録しないための間隔 */
const DOUBLE_TAP_MS = 600;

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useStore();
  const exercise = data?.exercises.find((e) => e.id === id);
  if (!data || !exercise) return <ErrorBanner />;
  return <Recorder key={id} data={data} exercise={exercise} />;
}

function Recorder({ data, exercise }: { data: WorkoutData; exercise: Exercise }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { addSet, removeSet } = useStore();
  const [values, setValues] = useState<SetValues>(() => suggestNext(data, exercise.id, Date.now()));
  const [selected, setSelected] = useState<string | null>(null);
  const lastPress = useRef(0);
  const list = useRef<ScrollViewInstance>(null);

  const now = Date.now();
  const today = setsOn(data, exercise.id, dayKey(now));
  const previous = previousSession(data, exercise.id, now);

  const record = () => {
    const pressedAt = Date.now();
    if (pressedAt - lastPress.current < DOUBLE_TAP_MS) return;
    lastPress.current = pressedAt;
    const next = addSet(exercise.id, values);
    setValues(suggestNext(next, exercise.id, Date.now()));
    setSelected(null);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}>
      <Stack.Screen
        options={{
          title: exercise.name,
          headerRight: () => (
            <HeaderButton label="編集" onPress={() => router.push({ pathname: '/edit', params: { id: exercise.id } })} />
          ),
        }}
      />
      <ErrorBanner />
      <ScrollView
        ref={list}
        style={styles.screen}
        contentContainerStyle={styles.log}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}>
        {previous.length > 0 && (
          <View style={styles.previous}>
            <Text style={[styles.caption, { color: t.muted }]}>前回 {formatDay(dayKey(previous[0].at), now)}</Text>
            <Text style={[styles.previousSets, { color: t.muted }]}>
              {previous.map((s) => `${formatWeight(s.weight)}×${s.reps}`).join('   ')}
            </Text>
          </View>
        )}
        {today.map((s, i) => (
          <View key={s.id} style={[styles.set, { borderBottomColor: t.line }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityHint="タップすると削除ボタンが出ます"
              onPress={() => setSelected(selected === s.id ? null : s.id)}
              style={styles.setMain}>
              <Text style={[styles.setIndex, { color: t.muted }]}>{i + 1}</Text>
              <Text style={[styles.setValue, { color: t.text }]}>
                {formatWeight(s.weight)} × {s.reps}回
              </Text>
            </Pressable>
            {selected === s.id && (
              <Pressable accessibilityRole="button" onPress={() => removeSet(s.id)} style={styles.remove}>
                <Text style={[styles.removeText, { color: t.danger }]}>削除</Text>
              </Pressable>
            )}
          </View>
        ))}
      </ScrollView>
      <View style={[styles.panel, { backgroundColor: t.surface, paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Stepper
          label="重量" unit="kg" decimal value={values.weight} step={exercise.step} clamp={clampWeight}
          onChange={(weight) => setValues((v) => ({ ...v, weight }))}
        />
        <Stepper
          label="回数" unit="回" value={values.reps} step={1} clamp={clampReps}
          onChange={(reps) => setValues((v) => ({ ...v, reps }))}
        />
        <PrimaryButton label={`${today.length + 1}セット目を記録`} onPress={record} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  log: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  previous: { gap: 4, paddingBottom: 12 },
  caption: { fontSize: 14 },
  previousSets: { fontSize: 16, lineHeight: 24, fontVariant: ['tabular-nums'] },
  set: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  setMain: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  setIndex: { width: 32, fontSize: 16, fontVariant: ['tabular-nums'] },
  setValue: { flex: 1, fontSize: 20, fontWeight: '600', fontVariant: ['tabular-nums'] },
  remove: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  removeText: { fontSize: 17, fontWeight: '600' },
  panel: { paddingHorizontal: 16, paddingTop: 16, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
});
