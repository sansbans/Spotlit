import React, { useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCommunity } from '@/community/CommunityContext';
import { Avatar, timeAgo } from '@/community/components';
import { Colors, Typography, Spacing, BorderRadius } from '@/constants/theme';

const STARTERS = [
  'Hi! Our patches sound really similar 👋',
  'How long did yours spread before it settled?',
  'What has helped you most so far?',
];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { me, getMember, messagesWith, sendMessage } = useCommunity();
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList>(null);
  const member = getMember(id);

  if (!member || !me) {
    return (
      <View style={styles.missing}>
        <Text style={{ color: Colors.textMuted }}>Conversation unavailable.</Text>
      </View>
    );
  }

  const messages = messagesWith(member.id);

  const send = async (text = draft) => {
    if (!text.trim()) return;
    await sendMessage(member.id, text);
    setDraft('');
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <Stack.Screen
        options={{
          headerTitle: () => (
            <Pressable style={styles.headerTitle} onPress={() => router.push(`/community/member/${member.id}`)}>
              <Avatar member={member} size={28} />
              <Text style={styles.headerHandle}>@{member.handle}</Text>
            </Pressable>
          ),
        }}
      />

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={
          <View style={styles.notice}>
            <Ionicons name="lock-closed-outline" size={14} color={Colors.textMuted} />
            <Text style={styles.noticeText}>
              {member.isDemo
                ? 'This is a sample member, so they won\'t reply. Messages to real members are delivered once the community server is connected.'
                : 'Be kind, and never share medical or personal details you are not comfortable with.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const mine = item.fromId === me.id;
          return (
            <View style={[styles.bubbleRow, mine && { justifyContent: 'flex-end' }]}>
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                <Text style={[styles.bubbleText, mine && { color: '#FFF' }]}>{item.body}</Text>
                <Text style={[styles.bubbleTime, mine && { color: 'rgba(255,255,255,0.7)' }]}>{timeAgo(item.createdAt)}</Text>
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          messages.length === 0 ? (
            <View style={styles.starters}>
              <Text style={styles.startersTitle}>Not sure how to start?</Text>
              {STARTERS.map((s) => (
                <Pressable key={s} style={styles.starter} onPress={() => send(s)}>
                  <Text style={styles.starterText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          ) : null
        }
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Message…"
          placeholderTextColor={Colors.textLight}
          multiline
          maxLength={1000}
        />
        <Pressable accessibilityLabel="Send message"
          style={[styles.sendBtn, !draft.trim() && { opacity: 0.4 }]} onPress={() => send()} disabled={!draft.trim()}>
          <Ionicons name="arrow-up" size={18} color="#FFF" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerHandle: { color: Colors.textInverse, fontWeight: Typography.bold, fontSize: Typography.md },
  list: { padding: Spacing.base, gap: Spacing.sm, flexGrow: 1 },
  notice: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceWarm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  noticeText: { flex: 1, fontSize: Typography.xs, color: Colors.textMuted, lineHeight: 16 },
  bubbleRow: { flexDirection: 'row' },
  bubble: { maxWidth: '80%', borderRadius: BorderRadius.xl, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: 2 },
  bubbleMine: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: Colors.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: Colors.borderLight },
  bubbleText: { fontSize: Typography.base, color: Colors.textPrimary, lineHeight: 21 },
  bubbleTime: { fontSize: 10, color: Colors.textLight, alignSelf: 'flex-end' },
  starters: { gap: Spacing.sm, marginTop: Spacing.lg },
  startersTitle: { fontSize: Typography.sm, color: Colors.textMuted, fontWeight: Typography.semibold },
  starter: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  starterText: { color: Colors.primaryLight, fontWeight: Typography.semibold, fontSize: Typography.sm },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    fontSize: Typography.base,
    color: Colors.textPrimary,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
});
