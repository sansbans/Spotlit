import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { PATCH_SIZES, PATCH_TRENDS } from '../types';
import type { FeedPost } from './CommunityContext';
import { matchTier, shortTreatment } from './matching';
import { CommunityProfile, PatchMatch, PatchSignature, POST_KINDS, REACTIONS, ReactionKind } from './types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Avatar ──────────────────────────────────────────────────────────────────

export function Avatar({ member, size = 40 }: { member: CommunityProfile; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: member.avatarColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#FFF', fontWeight: '800', fontSize: size * 0.42 }}>
        {member.handle.replace(/[^a-z]/gi, '').charAt(0).toUpperCase() || '•'}
      </Text>
    </View>
  );
}

// ─── Match badge ─────────────────────────────────────────────────────────────

export function MatchBadge({ score, compact }: { score: number; compact?: boolean }) {
  const tier = matchTier(score);
  return (
    <View style={[styles.matchBadge, { borderColor: tier.color }]}>
      <Ionicons name="git-compare-outline" size={12} color={tier.color} />
      <Text style={[styles.matchBadgeText, { color: tier.color }]}>
        {score}%{compact ? '' : ` · ${tier.label}`}
      </Text>
    </View>
  );
}

// ─── Patch fingerprint chips ─────────────────────────────────────────────────

export function SignatureChips({ sig, highlight }: { sig: PatchSignature; highlight?: PatchSignature }) {
  const trend = PATCH_TRENDS.find((t) => t.value === sig.trend);
  const size = PATCH_SIZES.find((s) => s.value === sig.size);
  const chips: { key: string; label: string; icon: IconName; same: boolean }[] = [
    { key: 'loc', label: sig.label, icon: 'body-outline', same: highlight?.bodyLocation === sig.bodyLocation },
  ];
  if (trend && sig.trend !== 'unsure')
    chips.push({ key: 'trend', label: trend.label, icon: trendIcon(sig.trend), same: highlight?.trend === sig.trend });
  if (size) chips.push({ key: 'size', label: `${size.label}-sized`, icon: 'resize-outline', same: highlight?.size === sig.size });
  if (sig.whiteHair) chips.push({ key: 'hair', label: 'White hairs', icon: 'cut-outline', same: highlight?.whiteHair === true });
  if (sig.treatment)
    chips.push({ key: 'tx', label: shortTreatment(sig.treatment), icon: 'medkit-outline', same: highlight?.treatment === sig.treatment });

  return (
    <View style={styles.chipWrap}>
      {chips.map((c) => (
        <View key={c.key} style={[styles.sigChip, c.same && styles.sigChipSame]}>
          <Ionicons name={c.icon} size={11} color={c.same ? Colors.textInverse : Colors.textSecondary} />
          <Text style={[styles.sigChipText, c.same && styles.sigChipTextSame]} numberOfLines={1}>
            {c.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function trendIcon(t: PatchSignature['trend']): IconName {
  if (t === 'spreading') return 'trending-up-outline';
  if (t === 'repigmenting') return 'leaf-outline';
  return 'remove-outline';
}

// ─── Post card ───────────────────────────────────────────────────────────────

export function PostCard({
  post,
  onPress,
  onAuthorPress,
  onReact,
  expanded,
}: {
  post: FeedPost;
  onPress?: () => void;
  onAuthorPress?: () => void;
  onReact: (r: ReactionKind) => void;
  expanded?: boolean;
}) {
  const kind = POST_KINDS.find((k) => k.value === post.kind)!;
  const [revealed, setRevealed] = useState(!post.sensitivePhoto);

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && onPress && { opacity: 0.96 }]} onPress={onPress}>
      <View style={styles.cardHeader}>
        <Pressable style={styles.authorRow} onPress={onAuthorPress} hitSlop={6}>
          <Avatar member={post.author} size={38} />
          <View style={{ flex: 1 }}>
            <Text style={styles.handle}>
              {post.isMine ? 'You' : `@${post.author.handle}`}
              {post.author.isDemo ? <Text style={styles.sampleTag}>  sample</Text> : null}
            </Text>
            <Text style={styles.meta}>
              {timeAgo(post.createdAt)}
              {post.dayNumber ? ` · Day ${post.dayNumber}` : ''}
            </Text>
          </View>
        </Pressable>
        {post.match && <MatchBadge score={post.match.score} compact />}
      </View>

      <View style={[styles.kindPill, { backgroundColor: kind.color + '18' }]}>
        <Ionicons name={kind.icon as IconName} size={12} color={kind.color} />
        <Text style={[styles.kindText, { color: kind.color }]}>{kind.label}</Text>
      </View>

      <Text style={styles.body} numberOfLines={expanded ? undefined : 5}>
        {post.body}
      </Text>

      {post.photo && (
        <Pressable onPress={() => setRevealed(true)} style={styles.photoWrap}>
          <Image source={{ uri: post.photo }} style={styles.photo} />
          {!revealed && (
            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill}>
              <View style={styles.revealInner}>
                <Ionicons name="eye-off-outline" size={22} color={Colors.textSecondary} />
                <Text style={styles.revealText}>Skin photo · tap to view</Text>
              </View>
            </BlurView>
          )}
        </Pressable>
      )}

      {post.patch && <SignatureChips sig={post.patch} highlight={post.match?.mine} />}

      <View style={styles.footer}>
        {REACTIONS.map((r) => {
          const active = post.myReactions.includes(r.value);
          return (
            <Pressable
              key={r.value}
              style={[styles.reaction, active && styles.reactionActive]}
              onPress={() => onReact(r.value)}
              hitSlop={4}
              accessibilityLabel={`${r.label}, ${post.reactions[r.value]}`}
            >
              <Text style={styles.reactionEmoji}>{r.emoji}</Text>
              <Text style={[styles.reactionCount, active && styles.reactionCountActive]}>
                {post.reactions[r.value] || r.label}
              </Text>
            </Pressable>
          );
        })}
        <View style={{ flex: 1 }} />
        <View style={styles.commentCount}>
          <Ionicons name="chatbubble-outline" size={15} color={Colors.textMuted} />
          <Text style={styles.reactionCount}>{post.commentCount}</Text>
        </View>
      </View>
    </Pressable>
  );
}

// ─── Twin card ───────────────────────────────────────────────────────────────

export function TwinCard({
  match,
  connected,
  onPress,
  onConnect,
}: {
  match: PatchMatch;
  connected: boolean;
  onPress: () => void;
  onConnect: () => void;
}) {
  const { member, theirs, mine, score, reasons } = match;
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.96 }]} onPress={onPress}>
      <View style={styles.cardHeader}>
        <View style={styles.authorRow}>
          <Avatar member={member} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.handle}>
              @{member.handle}
              {member.isDemo ? <Text style={styles.sampleTag}>  sample</Text> : null}
            </Text>
            <Text style={styles.meta}>
              {theirs.label} · {theirs.daysTracked} days tracked
            </Text>
          </View>
        </View>
        <MatchBadge score={score} />
      </View>

      <View style={styles.scoreTrack}>
        <View style={[styles.scoreFill, { width: `${score}%`, backgroundColor: matchTier(score).color }]} />
      </View>

      <Text style={styles.whyTitle}>Why you match{mine.label ? ` (your ${mine.label.toLowerCase()})` : ''}</Text>
      <View style={styles.reasons}>
        {reasons.slice(0, 4).map((r) => (
          <View key={r.label} style={styles.reasonRow}>
            <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
            <Text style={styles.reasonText}>{r.label}</Text>
          </View>
        ))}
      </View>

      <SignatureChips sig={theirs} highlight={mine} />

      <Pressable
        style={[styles.connectBtn, connected && styles.connectBtnOn]}
        onPress={onConnect}
        accessibilityRole="button"
      >
        <Ionicons
          name={connected ? 'chatbubbles' : 'person-add-outline'}
          size={16}
          color={connected ? Colors.primary : Colors.textInverse}
        />
        <Text style={[styles.connectText, connected && styles.connectTextOn]}>
          {connected ? 'Message' : 'Connect'}
        </Text>
      </Pressable>
    </Pressable>
  );
}

// ─── Segmented control ───────────────────────────────────────────────────────

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; badge?: number }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} style={[styles.segment, active && styles.segmentActive]} onPress={() => onChange(o.value)}>
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
            {!!o.badge && (
              <View style={styles.segBadge}>
                <Text style={styles.segBadgeText}>{o.badge}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.base,
    gap: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  authorRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  handle: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.textPrimary },
  sampleTag: { fontSize: Typography.xs, fontWeight: Typography.medium, color: Colors.textLight },
  meta: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },

  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    backgroundColor: Colors.surface,
  },
  matchBadgeText: { fontSize: Typography.xs, fontWeight: Typography.bold },

  kindPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
  },
  kindText: { fontSize: Typography.xs, fontWeight: Typography.semibold },
  body: { fontSize: Typography.base, color: Colors.textPrimary, lineHeight: 22 },

  photoWrap: { borderRadius: BorderRadius.lg, overflow: 'hidden', backgroundColor: Colors.surfaceWarm },
  photo: { width: '100%', aspectRatio: 4 / 5 },
  revealInner: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
  revealText: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: Typography.semibold },

  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sigChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceWarm,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    maxWidth: 200,
  },
  sigChipSame: { backgroundColor: Colors.primaryLight },
  sigChipText: { fontSize: Typography.xs, color: Colors.textSecondary, fontWeight: Typography.medium },
  sigChipTextSame: { color: Colors.textInverse },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.md,
  },
  reaction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
  },
  reactionActive: { backgroundColor: Colors.accentLight },
  reactionEmoji: { fontSize: 14 },
  reactionCount: { fontSize: Typography.xs, color: Colors.textMuted, fontWeight: Typography.semibold },
  reactionCountActive: { color: Colors.primary },
  commentCount: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  scoreTrack: { height: 6, borderRadius: 3, backgroundColor: Colors.borderLight, overflow: 'hidden' },
  scoreFill: { height: 6, borderRadius: 3 },
  whyTitle: {
    fontSize: Typography.xs,
    fontWeight: Typography.bold,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  reasons: { gap: 4, marginTop: -Spacing.xs },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reasonText: { fontSize: Typography.sm, color: Colors.textPrimary },

  connectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.sm + 2,
  },
  connectBtnOn: { backgroundColor: Colors.accentLight },
  connectText: { color: Colors.textInverse, fontWeight: Typography.bold, fontSize: Typography.sm },
  connectTextOn: { color: Colors.primary },

  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceWarm,
    borderRadius: BorderRadius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  segmentActive: { backgroundColor: Colors.primary },
  segmentText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  segmentTextActive: { color: Colors.textInverse },
  segBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBadgeText: { color: '#FFF', fontSize: 10, fontWeight: Typography.bold },
});
