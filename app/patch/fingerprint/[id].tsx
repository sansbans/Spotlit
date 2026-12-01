import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { usePatches } from '@/context/PatchContext';
import { Fingerprint, FingerprintEditor } from '@/community/FingerprintEditor';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

/** Edit the traits used to match a patch with patch twins. */
export default function FingerprintScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { getPatchById, updatePatch } = usePatches();
  const patch = getPatchById(id);
  const [fp, setFp] = useState<Fingerprint>({
    side: patch?.side,
    size: patch?.size,
    trend: patch?.trend,
    shape: patch?.shape,
    whiteHair: patch?.whiteHair,
  });

  if (!patch) return null;

  const save = async () => {
    await updatePatch(patch.id, fp);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text style={styles.title}>{patch.name}</Text>
        <Text style={styles.sub}>
          Describe how this patch looks right now. Update "Right now it's…" whenever it changes — your matches update with it.
        </Text>
        <FingerprintEditor value={fp} onChange={setFp} />
      </ScrollView>
      <View style={styles.bottom}>
        <Pressable style={styles.btn} onPress={save}>
          <Text style={styles.btnText}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.base, gap: Spacing.lg, paddingBottom: 40 },
  title: { fontSize: Typography['2xl'], fontWeight: Typography.extrabold, color: Colors.textPrimary },
  sub: { fontSize: Typography.base, color: Colors.textMuted, lineHeight: 22, marginTop: -Spacing.md },
  bottom: { padding: Spacing.base, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  btn: { backgroundColor: Colors.primary, borderRadius: BorderRadius.xl, paddingVertical: Spacing.md + 2, alignItems: 'center', ...Shadows.md },
  btnText: { color: Colors.textInverse, fontWeight: Typography.bold, fontSize: Typography.base },
});
