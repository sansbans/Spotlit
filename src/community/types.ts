import { PatchShape, PatchSide, PatchSize, PatchTrend } from '../types';

// ─── People ──────────────────────────────────────────────────────────────────

export type VitiligoType =
  | 'non-segmental'
  | 'segmental'
  | 'focal'
  | 'acrofacial'
  | 'universal'
  | 'unsure';

export const VITILIGO_TYPES: { value: VitiligoType; label: string; hint: string }[] = [
  { value: 'non-segmental', label: 'Non-segmental', hint: 'Patches on both sides of the body' },
  { value: 'segmental', label: 'Segmental', hint: 'One side or one area only' },
  { value: 'focal', label: 'Focal', hint: 'A few patches in one spot' },
  { value: 'acrofacial', label: 'Acrofacial', hint: 'Face, hands and feet' },
  { value: 'universal', label: 'Universal', hint: 'Most of the skin' },
  { value: 'unsure', label: 'Not sure yet', hint: 'Still figuring it out' },
];

/** Fitzpatrick-style skin tone, 1 (lightest) to 6 (deepest). Affects how visible patches are. */
export type SkinTone = 1 | 2 | 3 | 4 | 5 | 6;

export const SKIN_TONES: { value: SkinTone; color: string }[] = [
  { value: 1, color: '#F6E1D3' },
  { value: 2, color: '#E8C3A6' },
  { value: 3, color: '#D19F7A' },
  { value: 4, color: '#A86F48' },
  { value: 5, color: '#7A4A2A' },
  { value: 6, color: '#4A2A17' },
];

export interface CommunityProfile {
  id: string;
  handle: string; // pseudonymous — never a real name by default
  avatarColor: string;
  vitiligoType: VitiligoType;
  skinTone: SkinTone | null;
  yearsWithVitiligo: number | null;
  bio: string;
  /** If true this person shows up in other people's "patch twins" lists. */
  discoverable: boolean;
  joinedAt: string;
  isDemo?: boolean;
}

/**
 * The shareable, anonymised summary of a patch. This is what gets matched —
 * never the private notes or exact dates from the personal tracker.
 */
export interface PatchSignature {
  id: string;
  ownerId: string;
  localPatchId?: string; // links back to the private tracker patch (own patches only)
  label: string; // e.g. "Left hand"
  bodyLocation: string;
  side: PatchSide | null;
  size: PatchSize | null;
  trend: PatchTrend | null;
  shape: PatchShape | null;
  whiteHair: boolean | null;
  treatment: string;
  daysTracked: number;
}

// ─── Posts ───────────────────────────────────────────────────────────────────

export type PostKind = 'progress' | 'win' | 'question' | 'hard-day';

export const POST_KINDS: { value: PostKind; label: string; icon: string; color: string }[] = [
  { value: 'progress', label: 'Progress update', icon: 'trending-up-outline', color: '#7B4A1E' },
  { value: 'win', label: 'Small win', icon: 'sparkles-outline', color: '#2E7D32' },
  { value: 'question', label: 'Question', icon: 'help-circle-outline', color: '#1565C0' },
  { value: 'hard-day', label: 'Hard day', icon: 'rainy-outline', color: '#6A4C93' },
];

export type ReactionKind = 'me-too' | 'strength' | 'hopeful';

export const REACTIONS: { value: ReactionKind; emoji: string; label: string }[] = [
  { value: 'me-too', emoji: '🤝', label: 'Me too' },
  { value: 'strength', emoji: '💛', label: 'Strength' },
  { value: 'hopeful', emoji: '🌱', label: 'Hopeful' },
];

export interface Post {
  id: string;
  authorId: string;
  kind: PostKind;
  body: string;
  photo: string | null;
  /** Photo stays blurred until the viewer taps it. */
  sensitivePhoto: boolean;
  patch: PatchSignature | null;
  dayNumber: number | null;
  createdAt: string;
  reactions: Record<ReactionKind, number>;
  commentCount: number;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

// ─── Connections & chat ─────────────────────────────────────────────────────

export interface Message {
  id: string;
  threadId: string; // the other member's id
  fromId: string;
  body: string;
  createdAt: string;
}

// ─── Matching ────────────────────────────────────────────────────────────────

export interface MatchReason {
  label: string;
  weight: number;
}

export interface PatchMatch {
  mine: PatchSignature;
  theirs: PatchSignature;
  member: CommunityProfile;
  score: number; // 0–100
  reasons: MatchReason[];
}
