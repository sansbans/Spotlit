import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommunityProfile, Comment, Message, Post, ReactionKind } from './types';

/**
 * Device-local persistence for the community layer.
 *
 * This is the seam where a real backend plugs in: every function here maps
 * 1:1 onto a table in supabase/schema.sql. Until then, your profile, posts,
 * comments and messages live on this device and the rest of the community is
 * the sample data in seed.ts.
 */

const KEY = '@spotlit/community/state';

export interface CommunityState {
  me: CommunityProfile | null;
  sharedPatchIds: string[];
  myPosts: Post[];
  myComments: Comment[];
  myReactions: Record<string, ReactionKind[]>; // postId → reactions I gave
  connections: string[]; // member ids
  messages: Message[];
  hiddenPostIds: string[]; // reported posts
  blockedIds: string[];
  guidelinesAccepted: boolean;
}

export const EMPTY_STATE: CommunityState = {
  me: null,
  sharedPatchIds: [],
  myPosts: [],
  myComments: [],
  myReactions: {},
  connections: [],
  messages: [],
  hiddenPostIds: [],
  blockedIds: [],
  guidelinesAccepted: false,
};

export async function loadState(): Promise<CommunityState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...EMPTY_STATE, ...JSON.parse(raw) } : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

export async function saveState(state: CommunityState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}
