import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, ErrorBanner, HeaderButton, PrimaryButton } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { PARTS, STEPS, type Part, type WorkoutData } from '@/lib/workout';

export default function EditScreen() {
  const { data } = useStore();
  return data ? <EditForm data={data} /> : <ErrorBanner />;
}

function EditForm({ data }: { data: WorkoutData }) {
  const t = useTheme();
  const params = useLocalSearchParams<{ id?: string; part?: Part }>();
  const { saveExercise, hideExercise } = useStore();
  const existing = data.exercises.find((e) => e.id === params.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [part, setPart] = useState<Part>(existing?.part ?? params.part ?? '胸');
  const [step, setStep] = useState(existing?.step ?? 2.5);
  const [confirming, setConfirming] = useState(false);

  const trimmed = name.trim();
  const duplicate = data.exercises.some((e) => !e.hidden && e.id !== existing?.id && e.name === trimmed);

  const save = () => {
    const id = saveExercise({ id: existing?.id, name: trimmed, part, step });
    if (existing) router.back();
    else router.replace({ pathname: '/exercise/[id]', params: { id } });
  };
  const remove = () => {
    if (!existing) return;
    if (!confirming) return setConfirming(true);
    hideExercise(existing.id);
    router.dismissAll();
  };

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: existing ? '種目を編集' : '種目を追加',
          headerLeft: () => <HeaderButton label="キャンセル" onPress={() => router.back()} />,
        }}
      />
      <View style={styles.field}>
        <Text style={[styles.label, { color: t.muted }]}>種目名</Text>
        <TextInput
          accessibilityLabel="種目名"
          value={name}
          onChangeText={setName}
          autoFocus={!existing}
          maxLength={30}
          placeholder="例: インクラインプレス"
          placeholderTextColor={t.muted}
          style={[styles.input, { color: t.text, backgroundColor: t.surface }]}
        />
        {duplicate && <Text style={[styles.label, { color: t.danger }]}>同じ名前の種目がすでにあります。</Text>}
      </View>
      <View style={styles.field}>
        <Text style={[styles.label, { color: t.muted }]}>部位</Text>
        <View style={styles.chips}>
          {PARTS.map((p) => <Chip key={p} label={p} selected={part === p} onPress={() => setPart(p)} />)}
        </View>
      </View>
      <View style={styles.field}>
        <Text style={[styles.label, { color: t.muted }]}>「+」「−」1回で変わる重量</Text>
        <View style={styles.chips}>
          {STEPS.map((s) => <Chip key={s} label={`${s}kg`} selected={step === s} onPress={() => setStep(s)} />)}
        </View>
      </View>
      <PrimaryButton label={existing ? '保存する' : '追加する'} onPress={save} disabled={!trimmed || duplicate} />
      {existing && (
        <Pressable accessibilityRole="button" onPress={remove} style={styles.remove}>
          <Text style={[styles.removeText, { color: t.danger }]}>
            {confirming ? 'もう一度タップで削除(履歴は残ります)' : 'この種目を削除'}
          </Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: 16, gap: 24 },
  field: { gap: 8 },
  label: { fontSize: 15 },
  input: { minHeight: 52, borderRadius: 12, paddingHorizontal: 14, fontSize: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  remove: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: 16, fontWeight: '600' },
});
