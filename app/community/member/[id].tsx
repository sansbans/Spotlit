import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCommunity } from '@/community/CommunityContext';
import { Avatar, MatchBadge, PostCard, SignatureChips } from '@/community/components';
import { scorePatchMatch } from '@/community/matching';
import { SKIN_TONES, VITILIGO_TYPES } from '@/community/types';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { me, getMember, signaturesOf, postsBy, mySignatures, isConnected, toggleConnection, blockMember, toggleReaction } =
    useCommunity();
  const member = getMember(id);

  if (!member) {
    return (
      <View style={styles.missing}>
        <Text style={{ color: Colors.textMuted }}>This member isn't available.</Text>
      </View>
    );
  }

  const sigs = signaturesOf(member.id);
  const posts = postsBy(member.id);
  const connected = isConnected(member.id);
  const type = VITILIGO_TYPES.find((t) => t.value === member.vitiligoType);
  const tone = SKIN_TONES.find((t) => t.value === member.skinTone);

  const bestFor = (sigId: string) => {
    const theirs = sigs.find((s) => s.id === sigId)!;
    let best: { score: number; label: string } | null = null;
    for (const mine of mySignatures) {
      const { score } = scorePatchMatch(mine, theirs, me, member);
      if (!best || score > best.score) best = { score, label: mine.label };
    }
    return best;
  };

  const connect = () => {
    if (!me) return router.push('/community/join');
    if (connected) return router.push(`/community/chat/${member.id}`);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    toggleConnection(member.id);
  };

  const more = () =>
    Alert.alert(`@${member.handle}`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      ...(connected ? [{ text: 'Disconnect', onPress: () => toggleConnection(member.id) }] : []),
      {
        text: 'Block',
        style: 'destructive' as const,
        onPress: () =>
          Alert.alert('Block this member?', "You won't see their posts, replies or messages.", [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Block',
              style: 'destructive',
              onPress: async () => {
                await blockMember(member.id);
                router.back();
              },
            },
          ]),
      },
    ]);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          title: `@${member.handle}`,
          headerRight: () => (
            <Pressable onPress={more} hitSlop={10}>
              <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textInverse} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.header}>
        <Avatar member={member} size={76} />
        <Text style={styles.handle}>@{member.handle}</Text>
        {member.isDemo && <Text style={styles.sample}>Sample member</Text>}
        {member.bio ? <Text style={styles.bio}>{member.bio}</Text> : null}
        <View style={styles.facts}>
          {type && <Fact icon="finger-print-outline" text={type.label} />}
          {member.yearsWithVitiligo != null && (
            <Fact icon="time-outline" text={member.yearsWithVitiligo < 1 ? 'New to vitiligo' : `${member.yearsWithVitiligo} yrs with vitiligo`} />
          )}
          {tone && (
            <View style={styles.fact}>
              <View style={[styles.toneDot, { backgroundColor: tone.color }]} />
              <Text style={styles.factText}>Skin tone {tone.value}</Text>
            </View>
          )}
        </View>
        <Pressable style={[styles.connectBtn, connected && styles.connectBtnOn]} onPress={connect}>
          <Ionicons name={connected ? 'chatbubbles' : 'person-add-outline'} size={18} color={connected ? Colors.primary : '#FFF'} />
          <Text style={[styles.connectText, connected && { color: Colors.primary }]}>{connected ? 'Message' : 'Connect'}</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Their patches</Text>
      {sigs.map((s) => {
        const best = bestFor(s.id);
        return (
          <View key={s.id} style={styles.sigCard}>
            <View style={styles.sigHead}>
              <Text style={styles.sigLabel}>{s.label}</Text>
              {best && <MatchBadge score={best.score} compact />}
            </View>
            <Text style={styles.sigMeta}>{s.daysTracked} days tracked</Text>
            <SignatureChips sig={s} highlight={mySignatures.find((m) => m.label === best?.label)} />
            {best && best.score >= 50 && (
              <Text style={styles.sigMatch}>Very close to your {best.label.toLowerCase()}</Text>
            )}
          </View>
        );
      })}

      <Text style={styles.sectionTitle}>Updates</Text>
      {posts.length === 0 && <Text style={styles.empty}>No updates yet.</Text>}
      {posts.map((p) => (
        <PostCard
          key={p.id}
          post={p}
          onPress={() => router.push(`/community/post/${p.id}`)}
          onReact={(r) => (me ? toggleReaction(p.id, r) : router.push('/community/join'))}
        />
      ))}
    </ScrollView>
  );
}

function Fact({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }) {
  return (
    <View style={styles.fact}>
      <Ionicons name={icon} size={13} color={Colors.textSecondary} />
      <Text style={styles.factText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.base, paddingBottom: 40 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadows.sm,
  },
  handle: { fontSize: Typography.xl, fontWeight: Typography.extrabold, color: Colors.textPrimary },
  sample: { fontSize: Typography.xs, color: Colors.textLight, marginTop: -4 },
  bio: { fontSize: Typography.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.sm },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceWarm,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  factText: { fontSize: Typography.xs, color: Colors.textSecondary, fontWeight: Typography.medium },
  toneDot: { width: 12, height: 12, borderRadius: 6 },
  connectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing['2xl'],
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  connectBtnOn: { backgroundColor: Colors.accentLight },
  connectText: { color: '#FFF', fontWeight: Typography.bold, fontSize: Typography.base },
  sectionTitle: {
    fontSize: Typography.sm,
    fontWeight: Typography.bold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  sigCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  sigHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sigLabel: { fontSize: Typography.md, fontWeight: Typography.bold, color: Colors.textPrimary },
  sigMeta: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: -4 },
  sigMatch: { fontSize: Typography.sm, color: Colors.success, fontWeight: Typography.semibold },
  empty: { color: Colors.textMuted, marginBottom: Spacing.md },
});
