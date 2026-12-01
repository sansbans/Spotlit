import { CommunityProfile, Comment, PatchSignature, Post } from './types';

/**
 * Sample community used until a real backend is connected (see supabase/schema.sql).
 * Every member here is flagged `isDemo` and the UI labels them as sample members.
 */

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const DEMO_MEMBERS: CommunityProfile[] = [
  { id: 'm_amara', handle: 'amara.glows', avatarColor: '#C8956A', vitiligoType: 'non-segmental', skinTone: 5, yearsWithVitiligo: 3, bio: 'Hands and knees. Learning to stop hiding them in photos.', discoverable: true, joinedAt: hoursAgo(2000) },
  { id: 'm_ravi', handle: 'ravi_k', avatarColor: '#7B4A1E', vitiligoType: 'acrofacial', skinTone: 4, yearsWithVitiligo: 1, bio: 'Fingertips first, then around my lips. Tacrolimus + sunscreen gang.', discoverable: true, joinedAt: hoursAgo(1500) },
  { id: 'm_lena', handle: 'lena.spots', avatarColor: '#D4A843', vitiligoType: 'segmental', skinTone: 2, yearsWithVitiligo: 6, bio: 'Segmental on my left neck. Stable for 2 years now.', discoverable: true, joinedAt: hoursAgo(3000) },
  { id: 'm_tomas', handle: 'tomas.uvb', avatarColor: '#5D7B6F', vitiligoType: 'non-segmental', skinTone: 3, yearsWithVitiligo: 8, bio: '3x/week NB-UVB. Here to share what the long game looks like.', discoverable: true, joinedAt: hoursAgo(4000) },
  { id: 'm_noor', handle: 'noor_in_bloom', avatarColor: '#9C6B98', vitiligoType: 'non-segmental', skinTone: 4, yearsWithVitiligo: 2, bio: 'Started on my left hand. Spreading slowly. Feeling it.', discoverable: true, joinedAt: hoursAgo(900) },
  { id: 'm_jae', handle: 'jae.patchwork', avatarColor: '#4F6D8F', vitiligoType: 'focal', skinTone: 3, yearsWithVitiligo: 1, bio: 'One stubborn patch on my knee after a fall.', discoverable: true, joinedAt: hoursAgo(600) },
  { id: 'm_sofia', handle: 'sofia.repigments', avatarColor: '#B5651D', vitiligoType: 'non-segmental', skinTone: 3, yearsWithVitiligo: 4, bio: 'Opzelura for 7 months. Freckles coming back on my face!', discoverable: true, joinedAt: hoursAgo(2500) },
  { id: 'm_kofi', handle: 'kofi.k', avatarColor: '#6B4226', vitiligoType: 'acrofacial', skinTone: 6, yearsWithVitiligo: 5, bio: 'Feet and hands. Dad, runner, not letting it slow me.', discoverable: true, joinedAt: hoursAgo(3500) },
  { id: 'm_mei', handle: 'mei.mei', avatarColor: '#A86F48', vitiligoType: 'unsure', skinTone: 2, yearsWithVitiligo: 0, bio: 'Just noticed my first spots. Kind of scared tbh.', discoverable: true, joinedAt: hoursAgo(80) },
].map((m) => ({ ...m, isDemo: true } as CommunityProfile));

const sig = (
  id: string,
  ownerId: string,
  bodyLocation: string,
  side: PatchSignature['side'],
  size: PatchSignature['size'],
  trend: PatchSignature['trend'],
  shape: PatchSignature['shape'],
  whiteHair: boolean | null,
  treatment: string,
  daysTracked: number
): PatchSignature => ({
  id,
  ownerId,
  label: side === 'left' || side === 'right' ? `${side === 'left' ? 'Left' : 'Right'} ${bodyLocation.toLowerCase()}` : bodyLocation,
  bodyLocation,
  side,
  size,
  trend,
  shape,
  whiteHair,
  treatment,
  daysTracked,
});

export const DEMO_SIGNATURES: PatchSignature[] = [
  sig('s_amara_hand', 'm_amara', 'Hand', 'both', 'palm', 'stable', 'irregular', false, 'Tacrolimus (Protopic) 0.1%', 210),
  sig('s_amara_knee', 'm_amara', 'Knee', 'left', 'coin', 'spreading', 'round', false, 'Mometasone', 45),
  sig('s_ravi_fing', 'm_ravi', 'Fingers', 'both', 'dot', 'spreading', 'irregular', false, 'Tacrolimus (Protopic) 0.1%', 60),
  sig('s_ravi_face', 'm_ravi', 'Face', 'center', 'coin', 'stable', 'irregular', null, 'Tacrolimus (Protopic) 0.03%', 60),
  sig('s_lena_neck', 'm_lena', 'Neck', 'left', 'palm', 'stable', 'linear', true, 'Natural / No medication', 400),
  sig('s_tomas_back', 'm_tomas', 'Back', 'both', 'large', 'repigmenting', 'irregular', false, 'Phototherapy (NB-UVB)', 520),
  sig('s_tomas_hand', 'm_tomas', 'Hand', 'right', 'palm', 'stable', 'irregular', true, 'Phototherapy (NB-UVB)', 520),
  sig('s_noor_hand', 'm_noor', 'Hand', 'left', 'coin', 'spreading', 'irregular', false, 'Tacrolimus (Protopic) 0.1%', 38),
  sig('s_jae_knee', 'm_jae', 'Knee', 'right', 'coin', 'stable', 'round', false, 'Clobetasol Propionate', 75),
  sig('s_sofia_face', 'm_sofia', 'Face', 'both', 'palm', 'repigmenting', 'irregular', false, 'Ruxolitinib (Opzelura)', 215),
  sig('s_kofi_foot', 'm_kofi', 'Foot', 'both', 'palm', 'stable', 'irregular', true, 'Natural / No medication', 140),
  sig('s_kofi_hand', 'm_kofi', 'Hand', 'right', 'coin', 'spreading', 'irregular', false, 'Ruxolitinib (Opzelura)', 30),
  sig('s_mei_forearm', 'm_mei', 'Forearm', 'left', 'dot', 'unsure', 'confetti', null, '', 4),
];

const s =(id: string) => DEMO_SIGNATURES.find((x) => x.id === id) ?? null;

export const DEMO_POSTS: Post[] = [
  { id: 'p1', authorId: 'm_noor', kind: 'hard-day', body: "Noticed a new edge on the side of my left hand today. It's moved maybe 2mm since last month. I know it's small but it feels huge. Anyone else with a hand patch that spread before settling?", photo: null, sensitivePhoto: false, patch: s('s_noor_hand'), dayNumber: 38, createdAt: hoursAgo(3), reactions: { 'me-too': 14, strength: 22, hopeful: 3 }, commentCount: 2 },
  { id: 'p2', authorId: 'm_sofia', kind: 'win', body: 'Day 215 on Opzelura. Little brown freckles are showing up inside the patch on my cheek 🥹 They started around month 4, so if you\'re at month 2 and seeing nothing — hang in there.', photo: null, sensitivePhoto: false, patch: s('s_sofia_face'), dayNumber: 215, createdAt: hoursAgo(6), reactions: { 'me-too': 4, strength: 9, hopeful: 61 }, commentCount: 1 },
  { id: 'p3', authorId: 'm_ravi', kind: 'question', body: 'Fingertip people: how do you keep tacrolimus on long enough? I wash my hands 20 times a day at work.', photo: null, sensitivePhoto: false, patch: s('s_ravi_fing'), dayNumber: 60, createdAt: hoursAgo(9), reactions: { 'me-too': 27, strength: 2, hopeful: 0 }, commentCount: 2 },
  { id: 'p4', authorId: 'm_jae', kind: 'progress', body: "Knee patch hasn't grown in 6 weeks. My derm says stable is a good sign before trying anything new. Taking the boring win.", photo: null, sensitivePhoto: false, patch: s('s_jae_knee'), dayNumber: 75, createdAt: hoursAgo(14), reactions: { 'me-too': 6, strength: 8, hopeful: 12 }, commentCount: 0 },
  { id: 'p5', authorId: 'm_mei', kind: 'question', body: "Found tiny white dots on my forearm last week. Seeing a dermatologist on Thursday. What should I ask them? I don't really know anything yet.", photo: null, sensitivePhoto: false, patch: s('s_mei_forearm'), dayNumber: 4, createdAt: hoursAgo(20), reactions: { 'me-too': 18, strength: 40, hopeful: 5 }, commentCount: 2 },
  { id: 'p6', authorId: 'm_tomas', kind: 'progress', body: 'Year 1 vs now on my back with NB-UVB. Repigmentation comes in from hair follicles first, so it looks like spots before it fills in. Slow, but it moves.', photo: null, sensitivePhoto: false, patch: s('s_tomas_back'), dayNumber: 520, createdAt: hoursAgo(30), reactions: { 'me-too': 3, strength: 11, hopeful: 48 }, commentCount: 0 },
  { id: 'p7', authorId: 'm_amara', kind: 'win', body: 'Wore a short-sleeve dress to my cousin\'s wedding. Hands out, no gloves, no concealer. Three people asked about it and it was… fine? Actually nice.', photo: null, sensitivePhoto: false, patch: s('s_amara_hand'), dayNumber: 210, createdAt: hoursAgo(40), reactions: { 'me-too': 9, strength: 72, hopeful: 20 }, commentCount: 0 },
  { id: 'p8', authorId: 'm_kofi', kind: 'progress', body: 'New spot on my right hand, coin-sized. Starting Opzelura on it this week. Logging daily here so I can actually see if it does anything.', photo: null, sensitivePhoto: false, patch: s('s_kofi_hand'), dayNumber: 1, createdAt: hoursAgo(52), reactions: { 'me-too': 7, strength: 15, hopeful: 6 }, commentCount: 0 },
  { id: 'p9', authorId: 'm_lena', kind: 'progress', body: 'Segmental folks: mine spread for about a year, then just… stopped. Two years stable now. Not a promise for anyone, but it does happen.', photo: null, sensitivePhoto: false, patch: s('s_lena_neck'), dayNumber: 400, createdAt: hoursAgo(70), reactions: { 'me-too': 5, strength: 6, hopeful: 33 }, commentCount: 0 },
];

export const DEMO_COMMENTS: Comment[] = [
  { id: 'c1', postId: 'p1', authorId: 'm_amara', body: 'Mine did exactly this the first year. It hurt to watch. It settled — you are not alone in the waiting.', createdAt: hoursAgo(2) },
  { id: 'c2', postId: 'p1', authorId: 'm_kofi', body: 'Same hand, same feeling. Following your posts 💛', createdAt: hoursAgo(1) },
  { id: 'c3', postId: 'p2', authorId: 'm_noor', body: 'Needed to read this today. Thank you.', createdAt: hoursAgo(4) },
  { id: 'c4', postId: 'p3', authorId: 'm_amara', body: 'I put it on right before bed and wear thin cotton gloves overnight. Made a big difference for me.', createdAt: hoursAgo(8) },
  { id: 'c5', postId: 'p3', authorId: 'm_kofi', body: 'Night application + gloves here too.', createdAt: hoursAgo(7) },
  { id: 'c6', postId: 'p5', authorId: 'm_lena', body: 'Ask what type they think it is, whether to get bloodwork for thyroid, and what sun protection they recommend. And breathe — lots of us are here.', createdAt: hoursAgo(18) },
  { id: 'c7', postId: 'p5', authorId: 'm_sofia', body: 'Take photos now in the same light. Future you will be glad to have a baseline.', createdAt: hoursAgo(16) },
];
