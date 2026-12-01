export interface Patch {
  id: string;
  name: string;
  bodyLocation: string;
  coverPhoto: string | null;
  stressor: string;
  cause: string;
  medication: string;
  startDate: string; // YYYY-MM-DD
  targetDays: number; // default 60
  notes: string;
  isActive: boolean;
  createdAt: string;
  // ── Patch fingerprint (used to match you with people who have the same patch) ──
  // Optional so patches created before the community feature still load.
  side?: PatchSide;
  size?: PatchSize;
  trend?: PatchTrend;
  shape?: PatchShape;
  whiteHair?: boolean; // leukotrichia — white hairs growing inside the patch
}

export type PatchSide = 'left' | 'right' | 'both' | 'center';
export type PatchSize = 'dot' | 'coin' | 'palm' | 'large';
export type PatchTrend = 'spreading' | 'stable' | 'repigmenting' | 'unsure';
export type PatchShape = 'round' | 'irregular' | 'confetti' | 'linear';

export const PATCH_SIDES: { value: PatchSide; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'both', label: 'Both sides' },
  { value: 'center', label: 'Center' },
];

export const PATCH_SIZES: { value: PatchSize; label: string; hint: string }[] = [
  { value: 'dot', label: 'Dot', hint: 'smaller than a pea' },
  { value: 'coin', label: 'Coin', hint: 'about a coin' },
  { value: 'palm', label: 'Palm', hint: 'about your palm' },
  { value: 'large', label: 'Large', hint: 'bigger than a palm' },
];

export const PATCH_TRENDS: { value: PatchTrend; label: string; emoji: string }[] = [
  { value: 'spreading', label: 'Spreading', emoji: '↗' },
  { value: 'stable', label: 'Stable', emoji: '→' },
  { value: 'repigmenting', label: 'Repigmenting', emoji: '🌱' },
  { value: 'unsure', label: 'Not sure', emoji: '?' },
];

export const PATCH_SHAPES: { value: PatchShape; label: string; hint: string }[] = [
  { value: 'round', label: 'Round / oval', hint: 'smooth edges' },
  { value: 'irregular', label: 'Irregular', hint: 'jagged or map-like' },
  { value: 'confetti', label: 'Confetti', hint: 'tiny scattered dots' },
  { value: 'linear', label: 'Line / streak', hint: 'follows a line' },
];

export interface DailyLog {
  id: string;
  patchId: string;
  date: string; // YYYY-MM-DD
  photo: string | null; // URI — the timelapse frame
  ointmentApplied: boolean;
  ointmentName: string;
  applicationTime: string; // HH:MM
  notes: string;
  dayNumber: number; // day 1 to targetDays
  progress: 'improving' | 'same' | 'worsening';
  createdAt: string;
}

export interface PatchStats {
  currentStreak: number;
  longestStreak: number;
  totalLogged: number;
  progressPercent: number;
  lastLogDate: string | null;
  loggedToday: boolean;
}

export interface PatchWithStats extends Patch {
  stats: PatchStats;
  logs: DailyLog[];
}

export type ProgressMood = 'improving' | 'same' | 'worsening';

export const BODY_LOCATIONS = [
  'Face',
  'Neck',
  'Scalp',
  'Chest',
  'Back',
  'Shoulders',
  'Upper Arm',
  'Forearm',
  'Hand',
  'Fingers',
  'Abdomen',
  'Hip',
  'Thigh',
  'Knee',
  'Lower Leg',
  'Foot',
  'Other',
] as const;

export const COMMON_STRESSORS = [
  'Emotional Stress',
  'Physical Injury (Koebner)',
  'Sunburn',
  'Chemical Exposure',
  'Illness / Infection',
  'Hormonal Changes',
  'Autoimmune Trigger',
  'Unknown',
  'Other',
] as const;

export const COMMON_MEDICATIONS = [
  'Tacrolimus (Protopic) 0.1%',
  'Tacrolimus (Protopic) 0.03%',
  'Pimecrolimus (Elidel)',
  'Betamethasone',
  'Mometasone',
  'Clobetasol Propionate',
  'Ruxolitinib (Opzelura)',
  'Phototherapy (NB-UVB)',
  'Vitamin D Cream',
  'Natural / No medication',
  'Other',
] as const;
