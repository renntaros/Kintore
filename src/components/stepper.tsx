import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/lib/theme';
import { parseNumber } from '@/lib/workout';

type Props = {
  label: string;
  unit: string;
  value: number;
  step: number;
  decimal?: boolean;
  clamp: (n: number) => number;
  onChange: (n: number) => void;
};

/** 「−」「+」で増減。長押しで連続、数字をタップすると直接入力 */
export function Stepper({ label, unit, value, step, decimal, clamp, onChange }: Props) {
  const t = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const latest = useRef(value);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    latest.current = value;
  }, [value]);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const bump = (delta: number) => {
    setDraft(null);
    latest.current = clamp(latest.current + delta);
    onChange(latest.current);
  };

  const button = (sign: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}を${step}${unit}${sign > 0 ? '増やす' : '減らす'}`}
      onPress={() => bump(sign * step)}
      onLongPress={() => {
        stop();
        timer.current = setInterval(() => bump(sign * step), 90);
      }}
      delayLongPress={350}
      onPressOut={stop}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed ? t.line : t.background }]}>
      <Text style={[styles.sign, { color: t.text }]}>{sign > 0 ? '+' : '−'}</Text>
    </Pressable>
  );

  return (
    <View style={styles.row}>
      {button(-1)}
      <View style={styles.center}>
        <TextInput
          accessibilityLabel={`${label}(${unit})`}
          value={draft ?? String(value)}
          onFocus={() => setDraft(String(value))}
          onBlur={() => setDraft(null)}
          onChangeText={(text) => {
            setDraft(text);
            const n = parseNumber(text);
            if (n !== null) onChange(clamp(n));
          }}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          selectTextOnFocus
          maxLength={6}
          maxFontSizeMultiplier={1.2}
          style={[styles.value, { color: t.text }]}
        />
        <Text maxFontSizeMultiplier={1.3} style={[styles.unit, { color: t.muted }]}>
          {unit}
        </Text>
      </View>
      {button(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: { width: 76, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sign: { fontSize: 32, fontWeight: '500' },
  center: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' },
  value: { fontSize: 44, fontWeight: '700', fontVariant: ['tabular-nums'], textAlign: 'right', width: 118, padding: 0 },
  unit: { fontSize: 18, width: 34, marginLeft: 6 },
});
