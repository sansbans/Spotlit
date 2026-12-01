# Spotlit Community

A space for people with vitiligo to share how their patches change day to day, and to find people with the **same patch**: same spot, same size and shape, spreading or repigmenting the same way.

## What's in the app

| Where | What it does |
| --- | --- |
| **Community tab → Feed** | Progress updates, small wins, questions and hard days. "For you" ranks posts by how closely the poster's patch matches yours. You can filter by body area. Reactions are 🤝 Me too · 💛 Strength · 🌱 Hopeful. |
| **Community tab → Patch twins** | People ranked by patch similarity (0–100%), with the reasons spelled out ("Same spot: hand · Both currently spreading · Same treatment"). Connect, then message. |
| **Community tab → Chats** | One-to-one conversations with people you've connected with. |
| **Patch detail → "People with this patch"** | Shows how many people match this patch and links to its twins. You can also share an update about the patch from here. |
| **Patch fingerprint** | Side, size, shape, white hairs, and whether the patch is *spreading / stable / repigmenting*. This is set when you add a patch and can be edited from the patch detail screen. Updating the trend as it changes keeps your matches current. |
| **Community profile** | A pseudonymous handle, vitiligo type, optional skin tone and years with vitiligo, which patches to share, and whether others can find you. |

## Privacy model

- Your **daily logs, notes, dates and timelapse photos stay on the device**. Only a patch *signature* (location, side, size, shape, trend, white hairs, treatment, days tracked) is shared, and only for patches you switch on.
- You post under a handle, not your real name.
- Skin photos are blurred until tapped by default.
- You can report posts, block members (this hides their posts, replies and messages) and leave the community at any time.

## Matching

`src/community/matching.ts` scores two patches out of 100:

| Trait | Weight |
| --- | --- |
| Same body location (or 16 for the same region, e.g. hand ↔ fingers) | 35 |
| Same trend (spreading / stable / repigmenting) | 18 |
| Same size (or 5 for the next size up or down) | 10 |
| Same shape | 8 |
| Same treatment | 8 |
| White hairs match | 6 |
| Same vitiligo type | 6 |
| Same side (only when the location also matches) | 5 |
| Same skin tone (or 2 for the next tone) | 4 |

Labels: **Patch twin** ≥ 75 · **Very similar** ≥ 50 · **Similar** ≥ 30.

## Current state: device-local with sample members

There is no server yet. Your profile, posts, replies, reactions, connections and messages are saved on the device (`src/community/store.ts`). The rest of the community is sample members from `src/community/seed.ts`, which are labelled "sample" in the UI.

### Going live

1. Create a Supabase project and run `supabase/schema.sql`. It sets up the tables, row-level security, blocking and auto-hiding of posts after 3 reports.
2. Add `@supabase/supabase-js` and sign members in, for example with an email magic link or Sign in with Apple.
3. Replace the reads and writes in `CommunityContext.tsx` with Supabase queries. Each piece of state in `store.ts` maps to one table.
4. Upload post photos to a Storage bucket (`post-photos`). Strip EXIF location data before uploading.
5. Remove `seed.ts` once real members exist.
