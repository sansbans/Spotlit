import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCommunity } from '@/community/CommunityContext';
import { Avatar, PostCard, timeAgo } from '@/community/components';
import { Colors, Typography, Spacing, BorderRadius } from '@/constants/theme';

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { me, getPost, commentsFor, addComment, toggleReaction, reportPost, deletePost } = useCommunity();
  const [draft, setDraft] = useState('');
  const post = getPost(id);

  if (!post) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingText}>This post isn't available.</Text>
      </View>
    );
  }

  const comments = commentsFor(post.id);

  const menu = () => {
    if (post.isMine) {
      Alert.alert('Your post', undefined, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete post',
          style: 'destructive',
          onPress: async () => {
            await deletePost(post.id);
            router.back();
          },
        },
      ]);
    } else {
      Alert.alert('Report this post?', "It will be hidden for you and sent for review. Thanks for keeping this space safe.", [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report & hide',
          style: 'destructive',
          onPress: async () => {
            await reportPost(post.id);
            router.back();
          },
        },
      ]);
    }
  };

  const send = async () => {
    if (!me) return router.push('/community/join');
    await addComment(post.id, draft);
    Haptics.selectionAsync();
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={menu} hitSlop={10}>
              <Ionicons name={post.isMine ? 'ellipsis-horizontal' : 'flag-outline'} size={20} color={Colors.textInverse} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PostCard
          post={post}
          expanded
          onAuthorPress={() => !post.isMine && router.push(`/community/member/${post.authorId}`)}
          onReact={(r) => {
            if (!me) return router.push('/community/join');
            Haptics.selectionAsync();
            toggleReaction(post.id, r);
          }}
        />

        {post.match && post.match.score >= 50 && !post.isMine && (
          <Pressable style={styles.twinNudge} onPress={() => router.push(`/community/member/${post.authorId}`)}>
            <Ionicons name="git-compare-outline" size={18} color={Colors.success} />
            <Text style={styles.twinNudgeText}>
              Their patch is a {post.match.score}% match with your {post.match.mine.label.toLowerCase()}. See their journey →
            </Text>
          </Pressable>
        )}

        <Text style={styles.commentsTitle}>
          {comments.length} {comments.length === 1 ? 'reply' : 'replies'}
        </Text>
        {comments.map((c) => (
          <View key={c.id} style={styles.comment}>
            <Pressable onPress={() => c.author.id !== me?.id && router.push(`/community/member/${c.author.id}`)}>
              <Avatar member={c.author} size={32} />
            </Pressable>
            <View style={styles.commentBubble}>
              <Text style={styles.commentHandle}>
                {c.author.id === me?.id ? 'You' : `@${c.author.handle}`}
                <Text style={styles.commentTime}>  {timeAgo(c.createdAt)}</Text>
              </Text>
              <Text style={styles.commentBody}>{c.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder={me ? 'Reply with kindness…' : 'Join the community to reply'}
          placeholderTextColor={Colors.textLight}
          editable={!!me}
          multiline
          maxLength={500}
        />
        <Pressable
          accessibilityLabel="Send reply"
          style={[styles.sendBtn, !draft.trim() && me && { opacity: 0.4 }]}
          onPress={send}
          disabled={!!me && !draft.trim()}
        >
          <Ionicons name={me ? 'arrow-up' : 'person-add'} size={18} color="#FFF" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.base, paddingBottom: 30 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  missingText: { color: Colors.textMuted },
  twinNudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.successLight,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  twinNudgeText: { flex: 1, fontSize: Typography.sm, color: '#1B5E20', fontWeight: Typography.medium },
  commentsTitle: {
    fontSize: Typography.sm,
    fontWeight: Typography.bold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },
  comment: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  commentBubble: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 4,
  },
  commentHandle: { fontSize: Typography.sm, fontWeight: Typography.bold, color: Colors.textPrimary },
  commentTime: { fontSize: Typography.xs, fontWeight: Typography.regular, color: Colors.textLight },
  commentBody: { fontSize: Typography.base, color: Colors.textPrimary, lineHeight: 21 },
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
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
