import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePatches } from '../context/PatchContext';
import { PatchWithStats } from '../types';
import { generateId } from '../utils/dates';
import { scorePatchMatch } from './matching';
import { DEMO_COMMENTS, DEMO_MEMBERS, DEMO_POSTS, DEMO_SIGNATURES } from './seed';
import { CommunityState, EMPTY_STATE, loadState, saveState } from './store';
import {
  CommunityProfile,
  Comment,
  Message,
  PatchMatch,
  PatchSignature,
  Post,
  PostKind,
  ReactionKind,
} from './types';

export interface FeedPost extends Post {
  author: CommunityProfile;
  /** Best similarity between this post's patch and any of your shared patches. */
  match: { score: number; mine: PatchSignature } | null;
  myReactions: ReactionKind[];
  isMine: boolean;
}

interface NewPost {
  kind: PostKind;
  body: string;
  photo: string | null;
  sensitivePhoto: boolean;
  localPatchId: string | null;
}

interface CommunityContextValue {
  ready: boolean;
  me: CommunityProfile | null;
  guidelinesAccepted: boolean;
  sharedPatchIds: string[];
  mySignatures: PatchSignature[];
  connections: string[];

  saveProfile: (p: Omit<CommunityProfile, 'id' | 'joinedAt'>, sharedPatchIds: string[]) => Promise<void>;
  setPatchShared: (localPatchId: string, shared: boolean) => Promise<void>;
  leaveCommunity: () => Promise<void>;

  feed: FeedPost[];
  getPost: (id: string) => FeedPost | undefined;
  commentsFor: (postId: string) => (Comment & { author: CommunityProfile })[];
  createPost: (p: NewPost) => Promise<string>;
  deletePost: (id: string) => Promise<void>;
  toggleReaction: (postId: string, r: ReactionKind) => Promise<void>;
  addComment: (postId: string, body: string) => Promise<void>;
  reportPost: (postId: string) => Promise<void>;

  getMember: (id: string) => CommunityProfile | undefined;
  signaturesOf: (memberId: string) => PatchSignature[];
  postsBy: (memberId: string) => FeedPost[];
  /** Ranked patch twins. Pass a local patch id to match one patch; omit to use all your shared patches. */
  matchesFor: (localPatchId?: string) => PatchMatch[];

  isConnected: (memberId: string) => boolean;
  toggleConnection: (memberId: string) => Promise<void>;
  blockMember: (memberId: string) => Promise<void>;
  threads: { member: CommunityProfile; last: Message | null }[];
  messagesWith: (memberId: string) => Message[];
  sendMessage: (memberId: string, body: string) => Promise<void>;
}

const Ctx = createContext<CommunityContextValue | null>(null);

export function toSignature(p: PatchWithStats, ownerId: string): PatchSignature {
  const sidePrefix =
    p.side === 'left' ? 'Left ' : p.side === 'right' ? 'Right ' : '';
  return {
    id: `sig_${p.id}`,
    ownerId,
    localPatchId: p.id,
    label: `${sidePrefix}${sidePrefix ? p.bodyLocation.toLowerCase() : p.bodyLocation}`,
    bodyLocation: p.bodyLocation,
    side: p.side ?? null,
    size: p.size ?? null,
    trend: p.trend ?? null,
    shape: p.shape ?? null,
    whiteHair: p.whiteHair ?? null,
    treatment: p.medication,
    daysTracked: p.stats.totalLogged,
  };
}

export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const { patches } = usePatches();
  const [state, setState] = useState<CommunityState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const stateRef = useRef<CommunityState>(EMPTY_STATE);

  useEffect(() => {
    loadState().then((s) => {
      stateRef.current = s;
      setState(s);
      setReady(true);
    });
  }, []);

  const update = useCallback(async (fn: (s: CommunityState) => CommunityState) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    setState(next);
    await saveState(next);
  }, []);

  const { me } = state;

  const mySignatures = useMemo(() => {
    if (!me) return [];
    return patches
      .filter((p) => state.sharedPatchIds.includes(p.id))
      .map((p) => toSignature(p, me.id));
  }, [patches, state.sharedPatchIds, me]);

  const members = useMemo(() => {
    const list = DEMO_MEMBERS.filter((m) => !state.blockedIds.includes(m.id));
    return me ? [me, ...list] : list;
  }, [me, state.blockedIds]);

  const getMember = useCallback((id: string) => members.find((m) => m.id === id), [members]);

  const signaturesOf = useCallback(
    (memberId: string) =>
      me && memberId === me.id ? mySignatures : DEMO_SIGNATURES.filter((s) => s.ownerId === memberId),
    [me, mySignatures]
  );

  const bestMatch = useCallback(
    (theirs: PatchSignature | null, author: CommunityProfile) => {
      if (!theirs || !me || author.id === me.id || mySignatures.length === 0) return null;
      let best: { score: number; mine: PatchSignature } | null = null;
      for (const mine of mySignatures) {
        const { score } = scorePatchMatch(mine, theirs, me, author);
        if (!best || score > best.score) best = { score, mine };
      }
      return best;
    },
    [me, mySignatures]
  );

  const feed = useMemo<FeedPost[]>(() => {
    const all = [...state.myPosts, ...DEMO_POSTS];
    const extraComments = (postId: string) => state.myComments.filter((c) => c.postId === postId).length;
    return all
      .filter((p) => !state.hiddenPostIds.includes(p.id) && !state.blockedIds.includes(p.authorId))
      .map((p) => {
        const author = getMember(p.authorId);
        if (!author) return null;
        const mine = state.myReactions[p.id] ?? [];
        const reactions = { ...p.reactions };
        mine.forEach((r) => (reactions[r] = (reactions[r] ?? 0) + 1));
        return {
          ...p,
          reactions,
          commentCount: p.commentCount + extraComments(p.id),
          author,
          match: bestMatch(p.patch, author),
          myReactions: mine,
          isMine: !!me && p.authorId === me.id,
        } as FeedPost;
      })
      .filter((p): p is FeedPost => p !== null)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state, getMember, bestMatch, me]);

  const getPost = useCallback((id: string) => feed.find((p) => p.id === id), [feed]);

  const commentsFor = useCallback(
    (postId: string) =>
      [...DEMO_COMMENTS, ...state.myComments]
        .filter((c) => c.postId === postId && !state.blockedIds.includes(c.authorId))
        .map((c) => ({ ...c, author: getMember(c.authorId)! }))
        .filter((c) => c.author)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [state.myComments, state.blockedIds, getMember]
  );

  const postsBy = useCallback((memberId: string) => feed.filter((p) => p.authorId === memberId), [feed]);

  const matchesFor = useCallback(
    (localPatchId?: string): PatchMatch[] => {
      if (!me) return [];
      const source = localPatchId
        ? mySignatures.filter((s) => s.localPatchId === localPatchId)
        : mySignatures;
      // If the patch isn't shared yet, still let the person preview matches for it.
      const mine =
        source.length > 0
          ? source
          : localPatchId
          ? patches.filter((p) => p.id === localPatchId).map((p) => toSignature(p, me.id))
          : [];

      const bestPerMember = new Map<string, PatchMatch>();
      for (const theirs of DEMO_SIGNATURES) {
        const member = getMember(theirs.ownerId);
        if (!member || !member.discoverable) continue;
        for (const m of mine) {
          const { score, reasons } = scorePatchMatch(m, theirs, me, member);
          const prev = bestPerMember.get(member.id);
          if (!prev || score > prev.score) {
            bestPerMember.set(member.id, { mine: m, theirs, member, score, reasons });
          }
        }
      }
      return [...bestPerMember.values()].filter((m) => m.score >= 15).sort((a, b) => b.score - a.score);
    },
    [me, mySignatures, patches, getMember]
  );

  // ── Mutations ──────────────────────────────────────────────────────────────

  const saveProfile = useCallback<CommunityContextValue['saveProfile']>(
    (p, sharedPatchIds) =>
      update((s) => ({
        ...s,
        me: s.me ? { ...s.me, ...p } : { ...p, id: `me_${generateId()}`, joinedAt: new Date().toISOString() },
        sharedPatchIds,
        guidelinesAccepted: true,
      })),
    [update]
  );

  const setPatchShared = useCallback(
    (localPatchId: string, shared: boolean) =>
      update((s) => ({
        ...s,
        sharedPatchIds: shared
          ? [...new Set([...s.sharedPatchIds, localPatchId])]
          : s.sharedPatchIds.filter((id) => id !== localPatchId),
      })),
    [update]
  );

  const leaveCommunity = useCallback(() => update(() => EMPTY_STATE), [update]);

  const createPost = useCallback(
    async (p: NewPost) => {
      if (!me) throw new Error('Create a community profile first');
      const local = p.localPatchId ? patches.find((x) => x.id === p.localPatchId) : undefined;
      const post: Post = {
        id: `post_${generateId()}`,
        authorId: me.id,
        kind: p.kind,
        body: p.body.trim(),
        photo: p.photo,
        sensitivePhoto: p.sensitivePhoto,
        patch: local ? toSignature(local, me.id) : null,
        dayNumber: local ? local.stats.totalLogged || null : null,
        createdAt: new Date().toISOString(),
        reactions: { 'me-too': 0, strength: 0, hopeful: 0 },
        commentCount: 0,
      };
      await update((s) => ({
        ...s,
        myPosts: [post, ...s.myPosts],
        // Posting about a patch shares its (anonymised) signature for matching.
        sharedPatchIds: local ? [...new Set([...s.sharedPatchIds, local.id])] : s.sharedPatchIds,
      }));
      return post.id;
    },
    [me, patches, update]
  );

  const deletePost = useCallback(
    (id: string) => update((s) => ({ ...s, myPosts: s.myPosts.filter((p) => p.id !== id) })),
    [update]
  );

  const toggleReaction = useCallback(
    (postId: string, r: ReactionKind) =>
      update((s) => {
        const cur = s.myReactions[postId] ?? [];
        const next = cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r];
        return { ...s, myReactions: { ...s.myReactions, [postId]: next } };
      }),
    [update]
  );

  const addComment = useCallback(
    async (postId: string, body: string) => {
      if (!me || !body.trim()) return;
      const c: Comment = {
        id: `c_${generateId()}`,
        postId,
        authorId: me.id,
        body: body.trim(),
        createdAt: new Date().toISOString(),
      };
      await update((s) => ({ ...s, myComments: [...s.myComments, c] }));
    },
    [me, update]
  );

  const reportPost = useCallback(
    (postId: string) => update((s) => ({ ...s, hiddenPostIds: [...s.hiddenPostIds, postId] })),
    [update]
  );

  const isConnected = useCallback((id: string) => state.connections.includes(id), [state.connections]);

  const toggleConnection = useCallback(
    (id: string) =>
      update((s) => ({
        ...s,
        connections: s.connections.includes(id)
          ? s.connections.filter((x) => x !== id)
          : [...s.connections, id],
      })),
    [update]
  );

  const blockMember = useCallback(
    (id: string) =>
      update((s) => ({
        ...s,
        blockedIds: [...new Set([...s.blockedIds, id])],
        connections: s.connections.filter((x) => x !== id),
      })),
    [update]
  );

  const messagesWith = useCallback(
    (id: string) => state.messages.filter((m) => m.threadId === id),
    [state.messages]
  );

  const sendMessage = useCallback(
    async (memberId: string, body: string) => {
      if (!me || !body.trim()) return;
      const m: Message = {
        id: `msg_${generateId()}`,
        threadId: memberId,
        fromId: me.id,
        body: body.trim(),
        createdAt: new Date().toISOString(),
      };
      await update((s) => ({
        ...s,
        messages: [...s.messages, m],
        connections: s.connections.includes(memberId) ? s.connections : [...s.connections, memberId],
      }));
    },
    [me, update]
  );

  type Thread = { member: CommunityProfile; last: Message | null };
  const threads = useMemo(() => {
    return state.connections
      .map((id): Thread | null => {
        const member = getMember(id);
        if (!member) return null;
        const msgs = state.messages.filter((m) => m.threadId === id);
        return { member, last: msgs.length ? msgs[msgs.length - 1] : null };
      })
      .filter((t): t is Thread => t !== null)
      .sort((a, b) => (b.last?.createdAt ?? '').localeCompare(a.last?.createdAt ?? ''));
  }, [state.connections, state.messages, getMember]);

  const value: CommunityContextValue = {
    ready,
    me,
    guidelinesAccepted: state.guidelinesAccepted,
    sharedPatchIds: state.sharedPatchIds,
    mySignatures,
    connections: state.connections,
    saveProfile,
    setPatchShared,
    leaveCommunity,
    feed,
    getPost,
    commentsFor,
    createPost,
    deletePost,
    toggleReaction,
    addComment,
    reportPost,
    getMember,
    signaturesOf,
    postsBy,
    matchesFor,
    isConnected,
    toggleConnection,
    blockMember,
    threads,
    messagesWith,
    sendMessage,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCommunity() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCommunity must be used within CommunityProvider');
  return ctx;
}
