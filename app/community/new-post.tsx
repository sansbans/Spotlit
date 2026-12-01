import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCommunity } from '@/community/CommunityContext';
import { POST_KINDS, PostKind } from '@/community/types';
import { usePatches } from '@/context/PatchContext';
import { PhotoCapture } from '@/components/PhotoCapture';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

const PROMPTS: Record<PostKind, string> = {
  progress: 'What changed this week? New edges, freckles, color coming back, nothing at all…',
  win: 'Big or small — wore short sleeves, a freckle appeared, a good derm visit…',
  question: 'Ask the people who have been where you are…',
  'hard-day': "It's okay to not be okay. What's weighing on you?",
};

export default function NewPostScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ patchId?: string }>();
  const { createPost } = useCommunity();
  const { patches } = usePatches();

  const [kind, setKind] = useState<PostKind>('progress');
  const [body, setBody] = useState('');
  const [patchId, setPatchId] = useState<string | null>(params.patchId ?? patches.find((p) => p.isActive)?.id ?? null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [sensitive, setSensitive] = useState(true);
  const [posting, setPosting] = useState(false);

  const selected = patches.find((p) => p.id === patchId);
  const latestLogPhoto = selected ? [...selected.logs].reverse().find((l) => l.photo)?.photo ?? null : null;

  const post = async () => {
    if (body.trim().length < 3) {
      Alert.alert('Say a little more', 'Write a few words so people know how to support you.');
      return;
    }
    setPosting(true);
    try {
      const id = await createPost({ kind, body, photo, sensitivePhoto: sensitive, localPatchId: patchId });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(`/community/post/${id}`);
    } catch (e) {
      Alert.alert('Could not post', String(e));
      setPosting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.kindRow}>
          {POST_KINDS.map((k) => {
            const active = k.value === kind;
            return (
              <Pressable
                key={k.value}
                style={[styles.kind, active && { backgroundColor: k.color, borderColor: k.color }]}
                onPress={() => setKind(k.value)}
              >
                <Ionicons name={k.icon as any} size={16} color={active ? '#FFF' : k.color} />
                <Text style={[styles.kindText, active && { color: '#FFF' }]}>{k.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.body}
          value={body}
          onChangeText={setBody}
          placeholder={PROMPTS[kind]}
          placeholderTextColor={Colors.textLight}
          multiline
          autoFocus
          maxLength={1000}
        />

        <Text style={styles.label}>Which patch is this about?</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.patchRow}>
          <Pressable style={[styles.patchChip, !patchId && styles.patchChipActive]} onPress={() => setPatchId(null)}>
            <Text style={[styles.patchChipText, !patchId && styles.patchChipTextActive]}>General</Text>
          </Pressable>
          {patches.map((p) => (
            <Pressable
              key={p.id}
              style={[styles.patchChip, patchId === p.id && styles.patchChipActive]}
              onPress={() => setPatchId(p.id)}
            >
              <Text style={[styles.patchChipText, patchId === p.id && styles.patchChipTextActive]}>{p.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {selected && (
          <Text style={styles.hint}>
            Posting links this patch's anonymous fingerprint ({selected.bodyLocation.toLowerCase()}
            {selected.trend ? `, ${selected.trend}` : ''}) so people with the same patch find your update.
          </Text>
        )}

        <Text style={styles.label}>Photo (optional)</Text>
        {latestLogPhoto && !photo && (
          <Pressable style={styles.useLatest} onPress={() => setPhoto(latestLogPhoto)}>
            <Ionicons name="images-outline" size={18} color={Colors.primaryLight} />
            <Text style={styles.useLatestText}>Use my latest log photo of {selected?.name}</Text>
          </Pressable>
        )}
        <PhotoCapture uri={photo} onCapture={setPhoto} onClear={() => setPhoto(null)} label="Add a photo" size="sm" />
        {photo && (
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Blur until tapped</Text>
              <Text style={styles.hint}>People choose whether to view skin photos.</Text>
            </View>
            <Switch value={sensitive} onValueChange={setSensitive} trackColor={{ true: Colors.primary, false: Colors.borderLight }} thumbColor="#FFF" />
          </View>
        )}
      </ScrollView>

      <View style={styles.bottom}>
        <Pressable style={[styles.postBtn, (posting || body.trim().length < 3) && { opacity: 0.5 }]} onPress={post} disabled={posting}>
          <Ionicons name="paper-plane" size={18} color="#FFF" />
          <Text style={styles.postText}>Share with the community</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.base, gap: Spacing.md, paddingBottom: 40 },
  kindRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  kindText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary },
  body: {
    minHeight: 140,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.base,
    fontSize: Typography.md,
    lineHeight: 24,
    color: Colors.textPrimary,
    textAlignVertical: 'top',
  },
  label: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: Spacing.sm,
  },
  hint: { fontSize: Typography.xs, color: Colors.textMuted, lineHeight: 16 },
  patchRow: { gap: Spacing.sm },
  patchChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  patchChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  patchChipText: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: Typography.medium },
  patchChipTextActive: { color: Colors.textInverse },
  useLatest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surfaceWarm,
  },
  useLatestText: { color: Colors.primaryLight, fontWeight: Typography.semibold, fontSize: Typography.sm },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  toggleTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  bottom: { padding: Spacing.base, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing.md + 2,
    ...Shadows.md,
  },
  postText: { color: Colors.textInverse, fontWeight: Typography.bold, fontSize: Typography.base },
});
