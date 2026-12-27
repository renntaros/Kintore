import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStore } from '@/lib/store';
import { partColor, useTheme } from '@/lib/theme';
import type { Part } from '@/lib/workout';

export function PartMark({ part }: { part: Part }) {
  return <View style={[styles.mark, { backgroundColor: partColor[part] }]} />;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? t.text : t.surface }]}>
      <Text style={[styles.chipText, { color: selected ? t.background : t.text }]}>{label}</Text>
    </Pressable>
  );
}

export function HeaderButton({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={styles.header}>
      <Text style={[styles.headerText, { color: t.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function PrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: t.accent, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
      ]}>
      <Text style={[styles.primaryText, { color: t.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

export function ErrorBanner() {
  const t = useTheme();
  const { error } = useStore();
  if (!error) return null;
  return (
    <Text accessibilityRole="alert" style={[styles.error, { color: t.danger, backgroundColor: t.surface }]}>
      {error}
    </Text>
  );
}

const styles = StyleSheet.create({
  mark: { width: 6, height: 28, borderRadius: 2 },
  chip: { minHeight: 44, minWidth: 48, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 15, fontWeight: '600' },
  header: { minHeight: 36, paddingHorizontal: 8, justifyContent: 'center' },
  headerText: { fontSize: 17 },
  primary: { minHeight: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 20, fontWeight: '700' },
  error: { padding: 12, marginHorizontal: 16, marginTop: 12, borderRadius: 10, fontSize: 15 },
});
