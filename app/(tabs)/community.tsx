import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCommunity, FeedPost } from '@/community/CommunityContext';
import { Avatar, PostCard, Segmented, TwinCard, timeAgo } from '@/community/components';
import { usePatches } from '@/context/PatchContext';
import { EmptyState } from '@/components/EmptyState';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { ReactionKind } from '@/community/types';

type Tab = 'feed' | 'twins' | 'chats';

export default function CommunityScreen() {
  const params = useLocalSearchParams<{ tab?: Tab; patchId?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'feed');
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params.tab, params.patchId]);
  const { me, threads } = useCommunity();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'feed', label: 'Feed' },
            { value: 'twins', label: 'Patch twins' },
            { value: 'chats', label: 'Chats', badge: threads.length || undefined },
          ]}
        />
      </View>

      {tab === 'feed' && <FeedTab />}
      {tab === 'twins' && <TwinsTab key={params.patchId ?? 'all'} initialPatchId={params.patchId} />}
      {tab === 'chats' && <ChatsTab />}

      {tab === 'feed' && (
        <Pressable
          style={styles.fab}
          onPress={() => router.push(me ? '/community/new-post' : '/community/join')}
          accessibilityLabel="Share an update"
        >
          <Ionicons name="add" size={26} color={Colors.textInverse} />
          <Text style={styles.fabText}>Share</Text>
        </Pressable>
      )}
    </View>
  );
}

// ─── Feed ────────────────────────────────────────────────────────────────────

function FeedTab() {
  const router = useRouter();
  const { me, feed, toggleReaction, mySignatures } = useCommunity();
  const [sort, setSort] = useState<'for-you' | 'latest'>(mySignatures.length ? 'for-you' : 'latest');
  const [location, setLocation] = useState<string | null>(null);

  const locations = useMemo(
    () => [...new Set(feed.map((p) => p.patch?.bodyLocation).filter(Boolean) as string[])].sort(),
    [feed]
  );

  const posts = useMemo(() => {
    let list = location ? feed.filter((p) => p.patch?.bodyLocation === location) : feed;
    if (sort === 'for-you' && mySignatures.length) {
      // Blend similarity with freshness so a perfect match from last week doesn't bury today's posts.
      const rank = (p: FeedPost) => {
        const hours = (Date.now() - new Date(p.createdAt).getTime()) / 3600_000;
        if (p.isMine && hours < 1) return Infinity; // keep what you just posted on top
        return (p.match?.score ?? 0) - hours * 0.4;
      };
      list = [...list].sort((a, b) => rank(b) - rank(a));
    }
    return list;
  }, [feed, location, sort, mySignatures.length]);

  const react = (postId: string, r: ReactionKind) => {
    if (!me) return router.push('/community/join');
    Haptics.selectionAsync();
    toggleReaction(postId, r);
  };

  return (
    <FlatList
      data={posts}
      keyExtractor={(p) => p.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <View style={{ gap: Spacing.md, marginBottom: Spacing.md }}>
          {!me && <JoinBanner />}
          {me && mySignatures.length === 0 && (
            <InfoBanner
              icon="git-compare-outline"
              text="Share a patch to see how closely each post matches yours."
              action="Share a patch"
              onPress={() => router.push('/community/join')}
            />
          )}
          <View style={styles.sortRow}>
            {mySignatures.length > 0 && (
              <FilterChip label="For you" active={sort === 'for-you'} onPress={() => setSort('for-you')} icon="sparkles-outline" />
            )}
            <FilterChip label="Latest" active={sort === 'latest'} onPress={() => setSort('latest')} icon="time-outline" />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.locRow}>
            <FilterChip label="All areas" active={!location} onPress={() => setLocation(null)} />
            {locations.map((l) => (
              <FilterChip key={l} label={l} active={location === l} onPress={() => setLocation(l)} />
            ))}
          </ScrollView>
        </View>
      }
      renderItem={({ item }) => (
        <PostCard
          post={item}
          onPress={() => router.push(`/community/post/${item.id}`)}
          onAuthorPress={() => router.push(item.isMine ? '/community/join' : `/community/member/${item.authorId}`)}
          onReact={(r) => react(item.id, r)}
        />
      )}
      ListEmptyComponent={
        <EmptyState icon="chatbubbles-outline" title="Nothing here yet" subtitle="Be the first to share an update about this area." />
      }
    />
  );
}

// ─── Twins ───────────────────────────────────────────────────────────────────

function TwinsTab({ initialPatchId }: { initialPatchId?: string }) {
  const router = useRouter();
  const { me, mySignatures, matchesFor, isConnected, toggleConnection } = useCommunity();
  const { patches } = usePatches();
  const [patchId, setPatchId] = useState<string | undefined>(initialPatchId);

  if (!me) {
    return (
      <ScrollView contentContainerStyle={styles.list}>
        <JoinBanner />
      </ScrollView>
    );
  }

  if (patches.length === 0) {
    return (
      <EmptyState
        icon="body-outline"
        title="Add a patch first"
        subtitle="Patch twins are matched on location, size, shape, whether it's spreading, and treatment. Add a patch to find yours."
        actionLabel="Add a patch"
        onAction={() => router.push('/patch/add')}
      />
    );
  }

  if (mySignatures.length === 0) {
    return (
      <EmptyState
        icon="git-compare-outline"
        title="Share a patch to find twins"
        subtitle="Only an anonymous summary is shared — location, size, trend and treatment. Never your notes or photos."
        actionLabel="Choose patches to share"
        onAction={() => router.push('/community/join')}
      />
    );
  }

  const matches = matchesFor(patchId);

  return (
    <FlatList
      data={matches}
      keyExtractor={(m) => m.member.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <View style={{ gap: Spacing.md, marginBottom: Spacing.md }}>
          <Text style={styles.lead}>
            People whose patches look and behave most like yours. Matched on body location, whether it's spreading, size,
            shape, white hairs and treatment.
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.locRow}>
            <FilterChip label="All my patches" active={!patchId} onPress={() => setPatchId(undefined)} />
            {mySignatures.map((s) => (
              <FilterChip
                key={s.id}
                label={s.label}
                active={patchId === s.localPatchId}
                onPress={() => setPatchId(s.localPatchId)}
              />
            ))}
          </ScrollView>
        </View>
      }
      renderItem={({ item }) => (
        <TwinCard
          match={item}
          connected={isConnected(item.member.id)}
          onPress={() => router.push(`/community/member/${item.member.id}`)}
          onConnect={() => {
            if (isConnected(item.member.id)) router.push(`/community/chat/${item.member.id}`);
            else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              toggleConnection(item.member.id);
            }
          }}
        />
      )}
      ListEmptyComponent={
        <EmptyState
          icon="search-outline"
          title="No close matches yet"
          subtitle="Add more detail to your patch (size, shape, trend) for better matches."
        />
      }
    />
  );
}

// ─── Chats ───────────────────────────────────────────────────────────────────

function ChatsTab() {
  const router = useRouter();
  const { me, threads } = useCommunity();

  if (!me) {
    return (
      <ScrollView contentContainerStyle={styles.list}>
        <JoinBanner />
      </ScrollView>
    );
  }

  return (
    <FlatList
      data={threads}
      keyExtractor={(t) => t.member.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <Pressable style={styles.threadRow} onPress={() => router.push(`/community/chat/${item.member.id}`)}>
          <Avatar member={item.member} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={styles.threadName}>@{item.member.handle}</Text>
            <Text style={styles.threadLast} numberOfLines={1}>
              {item.last ? item.last.body : 'Connected — say hi 👋'}
            </Text>
          </View>
          {item.last && <Text style={styles.threadTime}>{timeAgo(item.last.createdAt)}</Text>}
        </Pressable>
      )}
      ListEmptyComponent={
        <EmptyState
          icon="people-outline"
          title="No connections yet"
          subtitle="Connect with your patch twins to compare notes and keep each other going."
        />
      }
    />
  );
}

// ─── Small pieces ────────────────────────────────────────────────────────────

function JoinBanner() {
  const router = useRouter();
  return (
    <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.join} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      <Text style={styles.joinTitle}>You're not the only one watching a patch change.</Text>
      <Text style={styles.joinSub}>
        Share your progress, find people with the same patch in the same spot, and get through the spreading days together.
      </Text>
      <Pressable style={styles.joinBtn} onPress={() => router.push('/community/join')}>
        <Text style={styles.joinBtnText}>Join the community</Text>
        <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
      </Pressable>
      <Text style={styles.joinNote}>Pseudonymous by default · You choose what's shared</Text>
    </LinearGradient>
  );
}

function InfoBanner({ icon, text, action, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string; action: string; onPress: () => void }) {
  return (
    <Pressable style={styles.info} onPress={onPress}>
      <Ionicons name={icon} size={20} color={Colors.primaryLight} />
      <Text style={styles.infoText}>{text}</Text>
      <Text style={styles.infoAction}>{action}</Text>
    </Pressable>
  );
}

function FilterChip({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}) {
  return (
    <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
      {icon && <Ionicons name={icon} size={13} color={active ? Colors.textInverse : Colors.textSecondary} />}
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  list: { padding: Spacing.base, paddingBottom: 110, flexGrow: 1 },
  lead: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 20 },

  sortRow: { flexDirection: 'row', gap: Spacing.sm },
  locRow: { gap: Spacing.sm, paddingRight: Spacing.base },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: Typography.medium },
  chipTextActive: { color: Colors.textInverse },

  join: { borderRadius: BorderRadius.xl, padding: Spacing.xl, gap: Spacing.md },
  joinTitle: { color: Colors.textInverse, fontSize: Typography.xl, fontWeight: Typography.extrabold, lineHeight: 28 },
  joinSub: { color: 'rgba(255,255,255,0.85)', fontSize: Typography.base, lineHeight: 22 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.accentLight,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md,
    marginTop: Spacing.xs,
  },
  joinBtnText: { color: Colors.primary, fontWeight: Typography.bold, fontSize: Typography.base },
  joinNote: { color: 'rgba(255,255,255,0.65)', fontSize: Typography.xs, textAlign: 'center' },

  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceWarm,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  infoText: { flex: 1, fontSize: Typography.sm, color: Colors.textSecondary },
  infoAction: { fontSize: Typography.sm, color: Colors.primary, fontWeight: Typography.bold },

  threadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  threadName: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.textPrimary },
  threadLast: { fontSize: Typography.sm, color: Colors.textMuted, marginTop: 2 },
  threadTime: { fontSize: Typography.xs, color: Colors.textLight },

  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    ...Shadows.lg,
  },
  fabText: { color: Colors.textInverse, fontWeight: Typography.bold, fontSize: Typography.base },
});
