import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import {
  PATCH_SHAPES,
  PATCH_SIDES,
  PATCH_SIZES,
  PATCH_TRENDS,
  PatchShape,
  PatchSide,
  PatchSize,
  PatchTrend,
} from '../types';

export interface Fingerprint {
  side?: PatchSide;
  size?: PatchSize;
  trend?: PatchTrend;
  shape?: PatchShape;
  whiteHair?: boolean;
}

/** Choice chips for the traits used to match patch twins. */
export function FingerprintEditor({ value, onChange }: { value: Fingerprint; onChange: (v: Fingerprint) => void }) {
  const set = <K extends keyof Fingerprint>(k: K, v: Fingerprint[K]) =>
    onChange({ ...value, [k]: value[k] === v ? undefined : v });

  return (
    <View style={styles.wrap}>
      <Group label="Right now it's…">
        {PATCH_TRENDS.map((t) => (
          <Choice key={t.value} label={`${t.emoji}  ${t.label}`} active={value.trend === t.value} onPress={() => set('trend', t.value)} />
        ))}
      </Group>
      <Group label="Side">
        {PATCH_SIDES.map((s) => (
          <Choice key={s.value} label={s.label} active={value.side === s.value} onPress={() => set('side', s.value)} />
        ))}
      </Group>
      <Group label="Size">
        {PATCH_SIZES.map((s) => (
          <Choice key={s.value} label={s.label} sub={s.hint} active={value.size === s.value} onPress={() => set('size', s.value)} />
        ))}
      </Group>
      <Group label="Shape">
        {PATCH_SHAPES.map((s) => (
          <Choice key={s.value} label={s.label} sub={s.hint} active={value.shape === s.value} onPress={() => set('shape', s.value)} />
        ))}
      </Group>
      <Group label="White hairs growing in the patch?">
        <Choice label="Yes" active={value.whiteHair === true} onPress={() => set('whiteHair', true)} />
        <Choice label="No" active={value.whiteHair === false} onPress={() => set('whiteHair', false)} />
      </Group>
    </View>
  );
}

export function fingerprintCompleteness(f: Fingerprint) {
  const filled = [f.side, f.size, f.trend, f.shape, f.whiteHair].filter((v) => v !== undefined).length;
  return filled / 5;
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

function Choice({ label, sub, active, onPress }: { label: string; sub?: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.choice, active && styles.choiceActive]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.choiceText, active && styles.choiceTextActive]}>{label}</Text>
      {sub && <Text style={[styles.choiceSub, active && styles.choiceSubActive]}>{sub}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.lg },
  group: { gap: Spacing.sm },
  label: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  choice: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  choiceActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  choiceText: { fontSize: Typography.sm, color: Colors.textPrimary, fontWeight: Typography.semibold },
  choiceTextActive: { color: Colors.textInverse },
  choiceSub: { fontSize: 10, color: Colors.textMuted, marginTop: 1 },
  choiceSubActive: { color: 'rgba(255,255,255,0.75)' },
});
