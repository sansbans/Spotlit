import React, { useEffect, useRef, useState } from 'react';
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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCommunity } from '@/community/CommunityContext';
import { fingerprintCompleteness } from '@/community/FingerprintEditor';
import { SKIN_TONES, SkinTone, VITILIGO_TYPES, VitiligoType } from '@/community/types';
import { usePatches } from '@/context/PatchContext';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

const AVATAR_COLORS = ['#C8956A', '#7B4A1E', '#D4A843', '#5D7B6F', '#9C6B98', '#4F6D8F', '#B5651D', '#6B4226'];
const ADJ = ['quiet', 'bright', 'brave', 'gentle', 'golden', 'spotted', 'sunny', 'steady'];
const NOUN = ['fox', 'moon', 'leaf', 'river', 'sparrow', 'pebble', 'comet', 'fern'];
const suggestHandle = () =>
  `${ADJ[Math.floor(Math.random() * ADJ.length)]}.${NOUN[Math.floor(Math.random() * NOUN.length)]}${Math.floor(Math.random() * 90 + 10)}`;

const GUIDELINES = [
  { icon: 'heart-outline', text: 'Be kind. Everyone here is somewhere different on the same road.' },
  { icon: 'medical-outline', text: 'Share experiences, not prescriptions. Nothing here replaces your dermatologist.' },
  { icon: 'eye-off-outline', text: 'Only share photos you are comfortable with. You can blur them until tapped.' },
  { icon: 'flag-outline', text: 'Report anything that sells "cures" or makes someone feel unsafe.' },
] as const;

export default function JoinScreen() {
  const router = useRouter();
  const { me, sharedPatchIds, saveProfile, leaveCommunity } = useCommunity();
  const { patches } = usePatches();

  const [handle, setHandle] = useState(me?.handle ?? suggestHandle());
  const [avatarColor, setAvatarColor] = useState(me?.avatarColor ?? AVATAR_COLORS[0]);
  const [vType, setVType] = useState<VitiligoType>(me?.vitiligoType ?? 'unsure');
  const [skinTone, setSkinTone] = useState<SkinTone | null>(me?.skinTone ?? null);
  const [years, setYears] = useState(me?.yearsWithVitiligo != null ? String(me.yearsWithVitiligo) : '');
  const [bio, setBio] = useState(me?.bio ?? '');
  const [discoverable, setDiscoverable] = useState(me?.discoverable ?? true);
  const [shared, setShared] = useState<string[]>(me ? sharedPatchIds : patches.map((p) => p.id));
  // Patches may still be loading when this screen opens; default new members to sharing all of them.
  const sharedTouched = useRef(false);
  useEffect(() => {
    if (!me && !sharedTouched.current) setShared(patches.map((p) => p.id));
  }, [me, patches]);
  const [agreed, setAgreed] = useState(!!me);

  const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9._]/g, '');
  const valid = cleanHandle.length >= 3 && agreed;

  const save = async () => {
    if (!valid) {
      Alert.alert('Almost there', cleanHandle.length < 3 ? 'Pick a handle with at least 3 characters.' : 'Please agree to the community guidelines.');
      return;
    }
    const y = parseInt(years, 10);
    await saveProfile(
      {
        handle: cleanHandle,
        avatarColor,
        vitiligoType: vType,
        skinTone,
        yearsWithVitiligo: Number.isFinite(y) ? y : null,
        bio: bio.trim(),
        discoverable,
      },
      shared
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const leave = () =>
    Alert.alert('Leave community?', 'Your profile, posts and chats on this device will be removed. Your private patch tracking stays.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          await leaveCommunity();
          router.back();
        },
      },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!me && (
          <View style={styles.intro}>
            <Text style={styles.title}>Find your people</Text>
            <Text style={styles.sub}>
              Nobody here sees your real name. You'll be matched with people whose patches are in the same place and
              changing the same way as yours.
            </Text>
          </View>
        )}

        <Section title="Your handle">
          <View style={styles.handleRow}>
            <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.avatarText}>{cleanHandle.replace(/[^a-z]/g, '').charAt(0).toUpperCase() || '•'}</Text>
            </View>
            <View style={styles.handleInputWrap}>
              <Text style={styles.at}>@</Text>
              <TextInput
                style={styles.handleInput}
                value={handle}
                onChangeText={setHandle}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={24}
              />
              <Pressable onPress={() => setHandle(suggestHandle())} hitSlop={8}>
                <Ionicons name="shuffle" size={20} color={Colors.primaryLight} />
              </Pressable>
            </View>
          </View>
          <View style={styles.colorRow}>
            {AVATAR_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setAvatarColor(c)}
                style={[styles.colorDot, { backgroundColor: c }, avatarColor === c && styles.colorDotActive]}
              />
            ))}
          </View>
        </Section>

        <Section title="Type of vitiligo" hint="Helps match you with people whose patches behave similarly.">
          <View style={styles.wrapRow}>
            {VITILIGO_TYPES.map((t) => (
              <Pressable key={t.value} style={[styles.typeCard, vType === t.value && styles.typeCardActive]} onPress={() => setVType(t.value)}>
                <Text style={[styles.typeLabel, vType === t.value && styles.typeLabelActive]}>{t.label}</Text>
                <Text style={[styles.typeHint, vType === t.value && styles.typeHintActive]}>{t.hint}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="Skin tone (optional)" hint="Patches look and feel very different on different skin tones.">
          <View style={styles.toneRow}>
            {SKIN_TONES.map((t) => (
              <Pressable
                key={t.value}
                onPress={() => setSkinTone(skinTone === t.value ? null : t.value)}
                style={[styles.tone, { backgroundColor: t.color }, skinTone === t.value && styles.toneActive]}
                accessibilityLabel={`Skin tone ${t.value}`}
              >
                {skinTone === t.value && <Ionicons name="checkmark" size={18} color={t.value > 3 ? '#FFF' : Colors.primary} />}
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="Years living with vitiligo (optional)">
          <TextInput
            style={styles.input}
            value={years}
            onChangeText={(v) => setYears(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            placeholder="e.g. 2"
            placeholderTextColor={Colors.textLight}
            maxLength={2}
          />
        </Section>

        <Section title="A line about you (optional)">
          <TextInput
            style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
            value={bio}
            onChangeText={setBio}
            placeholder="e.g. Hands and knees, 2 years in, trying tacrolimus."
            placeholderTextColor={Colors.textLight}
            multiline
            maxLength={140}
          />
        </Section>

        <Section
          title="Patches to share"
          hint="Only the location, side, size, shape, trend and treatment are shared — never your notes, dates or daily photos."
        >
          {patches.length === 0 ? (
            <Pressable style={styles.addPatch} onPress={() => router.push('/patch/add')}>
              <Ionicons name="add-circle-outline" size={20} color={Colors.primaryLight} />
              <Text style={styles.addPatchText}>Add a patch so we can find your twins</Text>
            </Pressable>
          ) : (
            patches.map((p) => {
              const on = shared.includes(p.id);
              const complete = fingerprintCompleteness(p);
              return (
                <View key={p.id} style={styles.patchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.patchName}>{p.name}</Text>
                    <Text style={styles.patchMeta}>
                      {p.bodyLocation}
                      {complete < 1 ? ' · ' : ''}
                      {complete < 1 && (
                        <Text style={styles.patchLink} onPress={() => router.push(`/patch/fingerprint/${p.id}`)}>
                          add details for better matches
                        </Text>
                      )}
                    </Text>
                  </View>
                  <Switch
                    value={on}
                    onValueChange={(v) => {
                      sharedTouched.current = true;
                      setShared((s) => (v ? [...s, p.id] : s.filter((x) => x !== p.id)));
                    }}
                    trackColor={{ true: Colors.primary, false: Colors.borderLight }}
                    thumbColor="#FFF"
                  />
                </View>
              );
            })
          )}
        </Section>

        <Section title="Privacy">
          <View style={styles.patchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.patchName}>Show me in patch-twin matches</Text>
              <Text style={styles.patchMeta}>Others with similar patches can find and connect with you.</Text>
            </View>
            <Switch
              value={discoverable}
              onValueChange={setDiscoverable}
              trackColor={{ true: Colors.primary, false: Colors.borderLight }}
              thumbColor="#FFF"
            />
          </View>
        </Section>

        <Section title="Community guidelines">
          <View style={styles.guidelines}>
            {GUIDELINES.map((g) => (
              <View key={g.text} style={styles.guideRow}>
                <Ionicons name={g.icon} size={18} color={Colors.primaryLight} />
                <Text style={styles.guideText}>{g.text}</Text>
              </View>
            ))}
            <Pressable style={styles.agreeRow} onPress={() => setAgreed((a) => !a)}>
              <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={22} color={Colors.primary} />
              <Text style={styles.agreeText}>I'll look out for the people here</Text>
            </Pressable>
          </View>
        </Section>

        {me && (
          <Pressable onPress={leave} style={styles.leave}>
            <Text style={styles.leaveText}>Leave community</Text>
          </Pressable>
        )}
      </ScrollView>

      <View style={styles.bottom}>
        <Pressable style={[styles.saveBtn, !valid && { opacity: 0.5 }]} onPress={save}>
          <Text style={styles.saveText}>{me ? 'Save profile' : 'Join & find my patch twins'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint && <Text style={styles.sectionHint}>{hint}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.base, paddingBottom: 40, gap: Spacing.xl },
  intro: { gap: Spacing.sm },
  title: { fontSize: Typography['2xl'], fontWeight: Typography.extrabold, color: Colors.textPrimary },
  sub: { fontSize: Typography.base, color: Colors.textSecondary, lineHeight: 22 },

  section: { gap: Spacing.sm },
  sectionTitle: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionHint: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: -4, lineHeight: 16 },

  handleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  handleInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
  },
  at: { fontSize: Typography.md, color: Colors.textMuted, fontWeight: Typography.bold },
  handleInput: { flex: 1, paddingVertical: Spacing.md, paddingHorizontal: 4, fontSize: Typography.md, color: Colors.textPrimary },
  colorRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  colorDotActive: { borderWidth: 3, borderColor: Colors.textPrimary },

  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  typeCard: {
    width: '48.5%',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 2,
  },
  typeCardActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeLabel: { fontSize: Typography.sm, fontWeight: Typography.bold, color: Colors.textPrimary },
  typeLabelActive: { color: Colors.textInverse },
  typeHint: { fontSize: Typography.xs, color: Colors.textMuted },
  typeHintActive: { color: 'rgba(255,255,255,0.75)' },

  toneRow: { flexDirection: 'row', gap: Spacing.sm },
  tone: { flex: 1, aspectRatio: 1, borderRadius: BorderRadius.full, alignItems: 'center', justifyContent: 'center', maxWidth: 48 },
  toneActive: { borderWidth: 3, borderColor: Colors.primary },

  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    fontSize: Typography.base,
    color: Colors.textPrimary,
  },

  patchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  patchName: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  patchMeta: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  patchLink: { color: Colors.primaryLight, fontWeight: Typography.bold, textDecorationLine: 'underline' },
  addPatch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
  },
  addPatchText: { color: Colors.primaryLight, fontWeight: Typography.semibold },

  guidelines: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  guideRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  guideText: { flex: 1, fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 20 },
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  agreeText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },

  leave: { alignItems: 'center', padding: Spacing.md },
  leaveText: { color: Colors.error, fontWeight: Typography.semibold },

  bottom: { padding: Spacing.base, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius.xl, paddingVertical: Spacing.md + 2, alignItems: 'center', ...Shadows.md },
  saveText: { color: Colors.textInverse, fontWeight: Typography.bold, fontSize: Typography.base },
});
