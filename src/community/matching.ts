import { PatchSize } from '../types';
import { CommunityProfile, MatchReason, PatchSignature } from './types';

/**
 * Patch-twin matching.
 *
 * Scores how similar two patches are, 0–100, and explains why. Body location
 * dominates (a hand patch behaves very differently from a face patch), then
 * whether it is spreading/stable/repigmenting, then the finer traits.
 * Person-level traits (vitiligo type, skin tone) add a smaller bonus because
 * they shape how a patch looks and responds to treatment.
 */

// Body locations that tend to behave alike are grouped so near-misses still score.
const REGION_GROUPS: Record<string, string> = {
  Face: 'head',
  Neck: 'head',
  Scalp: 'head',
  Chest: 'torso',
  Back: 'torso',
  Abdomen: 'torso',
  Shoulders: 'torso',
  Hip: 'torso',
  'Upper Arm': 'arm',
  Forearm: 'arm',
  Hand: 'extremity',
  Fingers: 'extremity',
  Foot: 'extremity',
  Thigh: 'leg',
  Knee: 'leg',
  'Lower Leg': 'leg',
};

// Places that get bumped, rubbed or injured a lot (Koebner-prone).
const FRICTION_SITES = new Set(['Hand', 'Fingers', 'Knee', 'Foot', 'Forearm']);

const SIZE_ORDER: PatchSize[] = ['dot', 'coin', 'palm', 'large'];

const W = {
  location: 35,
  region: 16,
  trend: 18,
  size: 10,
  sizeNear: 5,
  shape: 8,
  side: 5,
  whiteHair: 6,
  treatment: 8,
  type: 6,
  skinTone: 4,
  skinToneNear: 2,
} as const;

const MAX = W.location + W.trend + W.size + W.shape + W.side + W.whiteHair + W.treatment + W.type + W.skinTone;

export function scorePatchMatch(
  mine: PatchSignature,
  theirs: PatchSignature,
  me: CommunityProfile | null,
  them: CommunityProfile
): { score: number; reasons: MatchReason[] } {
  const reasons: MatchReason[] = [];
  let pts = 0;
  const add = (weight: number, label: string) => {
    pts += weight;
    reasons.push({ label, weight });
  };

  // Location
  if (mine.bodyLocation === theirs.bodyLocation) {
    add(W.location, `Same spot: ${theirs.bodyLocation.toLowerCase()}`);
  } else {
    const a = REGION_GROUPS[mine.bodyLocation];
    const b = REGION_GROUPS[theirs.bodyLocation];
    if (a && a === b) add(W.region, `Similar area (${theirs.bodyLocation.toLowerCase()})`);
    else if (FRICTION_SITES.has(mine.bodyLocation) && FRICTION_SITES.has(theirs.bodyLocation)) {
      add(W.region / 2, 'Both on high-friction skin');
    }
  }

  // Trend — the "everyday progression" part
  if (mine.trend && theirs.trend && mine.trend !== 'unsure' && mine.trend === theirs.trend) {
    add(W.trend, trendReason(mine.trend));
  }

  // Size
  if (mine.size && theirs.size) {
    const d = Math.abs(SIZE_ORDER.indexOf(mine.size) - SIZE_ORDER.indexOf(theirs.size));
    if (d === 0) add(W.size, 'Same size');
    else if (d === 1) add(W.sizeNear, 'Similar size');
  }

  if (mine.shape && mine.shape === theirs.shape) add(W.shape, `Same shape (${mine.shape})`);

  if (mine.side && theirs.side && mine.side === theirs.side && mine.bodyLocation === theirs.bodyLocation) {
    add(W.side, 'Same side of the body');
  }

  if (mine.whiteHair !== null && mine.whiteHair === theirs.whiteHair) {
    add(W.whiteHair, mine.whiteHair ? 'Both have white hairs in the patch' : 'No white hairs in either');
  }

  if (mine.treatment && mine.treatment === theirs.treatment && mine.treatment !== 'Other') {
    add(W.treatment, `Same treatment: ${shortTreatment(mine.treatment)}`);
  }

  // Person-level traits
  if (me) {
    if (me.vitiligoType !== 'unsure' && me.vitiligoType === them.vitiligoType) {
      add(W.type, `Both ${me.vitiligoType}`);
    }
    if (me.skinTone && them.skinTone) {
      const d = Math.abs(me.skinTone - them.skinTone);
      if (d === 0) add(W.skinTone, 'Same skin tone');
      else if (d === 1) add(W.skinToneNear, 'Similar skin tone');
    }
  }

  reasons.sort((a, b) => b.weight - a.weight);
  return { score: Math.round((pts / MAX) * 100), reasons };
}

function trendReason(t: string) {
  if (t === 'spreading') return 'Both currently spreading';
  if (t === 'stable') return 'Both holding stable';
  if (t === 'repigmenting') return 'Both repigmenting';
  return 'Same trend';
}

export function shortTreatment(t: string) {
  return t.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Human label for how close a match is. */
export function matchTier(score: number): { label: string; color: string } {
  if (score >= 75) return { label: 'Patch twin', color: '#2E7D32' };
  if (score >= 50) return { label: 'Very similar', color: '#7B4A1E' };
  if (score >= 30) return { label: 'Similar', color: '#A0652E' };
  return { label: 'Some overlap', color: '#A0784E' };
}
