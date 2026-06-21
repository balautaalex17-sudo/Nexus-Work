---
title: "feat: Phase 0b — Account & Settings foundation"
type: feat
status: active
date: 2026-06-21
---

# feat: Phase 0b — Account & Settings foundation

## Summary

Build the foundational Account & Settings layer from `docs/roadmap.md` Phase 0b:
extend the existing `profiles` table with profile + preference columns, add a
`/settings` hub where the learner edits their profile and preferences, and ship
account management — change password, sign out everywhere, export my data, and
delete my account (GDPR). This is the home that later phases plug their
preferences into; it does not yet wire consumption of those preferences.

## Problem Frame

`profiles` already exists ([0001_init.sql](supabase/migrations/0001_init.sql):
`id`, `email`, `display_name`, `created_at`, RLS view/update-own, and an
`on_auth_user_created` trigger that auto-provisions a row per signup). Nothing
in the app currently reads or writes profile data beyond signup. Everything
downstream (Phase 1 native-language explanations, Phase 3 study planner, Phase 8
accessibility) assumes a profile store and a settings surface exist, so this is
table-stakes infrastructure. The GDPR delete/export path ships *with* the basics
per the roadmap risk-killer — retrofitting account deletion later is painful and
there will be EU users from day one.

## Assumptions

These are scope bets made to proceed autonomously; each is safe to revisit.

- A1. Extend the existing `profiles` table; do not create a new one. New columns are additive and nullable (or defaulted), so production (which never reads them) is unaffected.
- A2. Scope = profile fields + preferences hub + account management (change password, sign out everywhere, export data, delete account). **Email change is deferred** (needs a confirm-email round trip / SMTP and is riskier); **billing is deferred** to when payments exist (roadmap says "stub now").
- A3. This phase only *stores* preferences. Consuming them (the listening player reading a default speed, Phase 1 reading native language) is deferred to the consuming phases, matching the roadmap's separation.
- A4. The migration is applied to the live Supabase project (shared by all previews) via the Supabase MCP so the preview works. It is additive `ALTER TABLE`, safe for the production app.

## Key Technical Decisions

- Extend `profiles` with `native_language`, `ui_language`, `target_exam`, `exam_date`, `cefr_level`, `preferences jsonb`, `updated_at`. Scalar exam/CEFR fields get idempotent `CHECK` constraints (drop-if-exists then add); free-form/forward-looking preferences live in the `preferences` JSONB so new phases add keys without migrations.
- RLS is unchanged for reads/updates (existing policies are table-wide, so they cover new columns). Add one `insert` policy (`auth.uid() = id`) so a save can `upsert` defensively even though the trigger already provisions every row.
- Settings save is a single `updateProfileAction` validated by Zod (`profileUpdateSchema`), mirroring the existing server-action + `safeActionError` + quota pattern. The `/settings` server component reads the row directly (RLS scopes to the user); only writes go through the action.
- Account management reuses Supabase auth primitives: change password = re-auth with current password via `signInWithPassword` then `updateUser({ password })`; sign out everywhere = `signOut({ scope: "global" })`; delete = `createAdminClient().auth.admin.deleteUser(id)` which cascades to `history`, `api_usage`, `custom_drill_sets`, `profiles` (all FK `on delete cascade`). Export = gather profile + all `history` rows into a JSON blob downloaded client-side.
- Delete is gated by a typed email confirmation in the UI (must match the account email) so it can never fire accidentally.

## Implementation Units

### U1. Extend the profiles table (migration 0017) and apply it live

- Goal: add profile + preference columns and an insert policy to `profiles`.
- Requirements: foundation for U2-U5.
- Dependencies: none.
- Files: `supabase/migrations/0017_profile_settings.sql`
- Approach: `alter table public.profiles add column if not exists` for `native_language text`, `ui_language text not null default 'en'`, `target_exam text`, `exam_date date`, `cefr_level text`, `preferences jsonb not null default '{}'::jsonb`, `updated_at timestamptz not null default now()`. Add idempotent CHECK constraints for `target_exam` (∈ EXAM_CODES or null) and `cefr_level` (∈ A1..C2 or null) via `drop constraint if exists` then `add constraint`. Add `insert` RLS policy `Users can insert own profile` with check `(select auth.uid()) = id`. Before applying: `list_migrations` to confirm live state; apply via Supabase MCP `apply_migration`; verify with `list_tables` that the columns exist.
- Patterns to follow: [0001_init.sql](supabase/migrations/0001_init.sql), [0004_optimize_history_rls.sql](supabase/migrations/0004_optimize_history_rls.sql) (RLS policy style).
- Test scenarios (manual): after apply, `list_tables` shows the seven new columns on `profiles`; a `select` of the current user's row succeeds; an `update` of a new column for the current user succeeds under RLS.
- Verification: migration recorded in `list_migrations`; columns present.

### U2. Profile data layer + update action

- Goal: typed profile shape + a validated save action.
- Requirements: R-store.
- Dependencies: U1.
- Files:
  - `src/lib/profile/types.ts` (client-safe: `profileUpdateSchema`, `Profile`/`ProfilePreferences` types, `CEFR_LEVELS`, `UI_LANGUAGES`, `NATIVE_LANGUAGES` constants, `DEFAULT_PREFERENCES`)
  - `src/actions/profile.ts` (`updateProfileAction`)
- Approach: `profileUpdateSchema` validates display name (≤80), native language (code from `NATIVE_LANGUAGES`), `ui_language` (∈ `UI_LANGUAGES`, only `en` for now), `target_exam` (`examSchema` or null), `exam_date` (ISO date or null), `cefr_level` (enum or null), and a `preferences` object (`audio.defaultPlaybackRate` 0.5-2, `language.explanationsInNativeLanguage` bool). `updateProfileAction` resolves the user via `getClaims()`, validates, and `upsert`s the row (`updated_at = now()`), returning `{ ok: true }` or `{ error }`.
- Patterns to follow: the Zod-in-action pattern in [practice.ts](src/actions/practice.ts); `safeActionError`; `getClaims()` auth (per the generation-action perf pattern).
- Test scenarios (manual): valid save persists and round-trips on reload; invalid `target_exam` is rejected with a friendly error; `preferences` merges rather than clobbering unspecified keys.
- Verification: `npx tsc --noEmit` green; save persists across reload on the preview.

### U3. Settings page + preferences form + nav entry

- Goal: the `/settings` hub for editing profile + preferences.
- Requirements: R-hub.
- Dependencies: U2.
- Files:
  - `src/app/(app)/settings/page.tsx` (server: fetch profile, render the form)
  - `src/components/SettingsForm.tsx` (client: Profile / Study / Audio / Language sections, one Save)
  - `src/app/(app)/layout.tsx` (add a Settings nav entry)
- Approach: server component reads the current user's `profiles` row (RLS-scoped) and passes it to `SettingsForm`. The form holds local state, renders sectioned cards (Profile: display name, native language, CEFR; Study: target exam, exam date; Audio: default playback speed; Language: UI language + "explain in my language" toggle), and calls `updateProfileAction` on Save with success/error feedback. Add `{ href: "/settings", label: "Settings" }` to `NAV_LINKS`.
- Patterns to follow: [UpdatePasswordForm.tsx](src/components/UpdatePasswordForm.tsx) (form + `Button`/`Input`); [PracticeSelectorForm.tsx](src/components/PracticeSelectorForm.tsx) (selects); the `Card`/`Section` UI primitives.
- Test scenarios (manual): page loads with current values prefilled; editing + Save shows success and persists on reload; exam-date picker accepts a future date; Settings appears in the nav and routes correctly.
- Verification: build green; the four sections render and save on the preview.

### U4. Account security — change password + sign out everywhere

- Goal: in-app password change and global sign-out.
- Requirements: R-account.
- Dependencies: none (independent of U2/U3; lives on the settings page).
- Files:
  - `src/actions/account.ts` (`changePasswordAction`, `signOutEverywhereAction`)
  - `src/components/AccountSecurity.tsx` (client: change-password form + sign-out-everywhere button)
- Approach: `changePasswordAction` reads the user's email from the session, re-authenticates with the submitted current password via `signInWithPassword`, then `updateUser({ password })`; returns `{error?|message?}` (`AuthState` shape) and enforces the 8-char/confirm rules. `signOutEverywhereAction` calls `signOut({ scope: "global" })` then `redirect("/login")`. The component uses `useActionState` for the password form and a plain `<form action={signOutEverywhereAction}>` for the button.
- Patterns to follow: [actions.ts](<src/app/(auth)/actions.ts>) `updatePasswordAction` / `logoutAction`; `useActionState` in [UpdatePasswordForm.tsx](src/components/UpdatePasswordForm.tsx).
- Test scenarios (manual): correct current password + matching new password updates it (verify by logging in with the new one); wrong current password is rejected; mismatched confirmation is rejected; sign-out-everywhere returns to `/login`.
- Verification: build green; password change works end-to-end on the preview.

### U5. Data & privacy — export my data + delete my account

- Goal: GDPR export and self-service account deletion.
- Requirements: R-gdpr.
- Dependencies: none (independent; lives on the settings page).
- Files:
  - `src/actions/account.ts` (`exportDataAction`, `deleteAccountAction` — same file as U4)
  - `src/components/AccountDataControls.tsx` (client: export button + delete "danger zone")
- Approach: `exportDataAction` gathers the user's `profiles` row + all `history` rows (RLS-scoped) and returns a JSON-serializable object; the client serializes it and triggers a `Blob` download (`nexus-data-export.json`). `deleteAccountAction` takes a typed `confirmEmail`, verifies it equals the session email, then `createAdminClient().auth.admin.deleteUser(userId)` (cascades to all user-owned tables), then `signOut()` + `redirect("/login")`. The danger-zone UI requires the user to type their email to enable the delete button.
- Patterns to follow: [admin.ts](src/lib/supabase/admin.ts) `createAdminClient`; `safeActionError`; the typed-confirmation pattern in existing delete buttons ([AttemptDeleteButton.tsx](src/components/AttemptDeleteButton.tsx)).
- Test scenarios (manual): export downloads a JSON file containing the profile + history; delete is disabled until the typed email matches; a confirmed delete removes the account and redirects to login (and that user can no longer log in); mismatched email is rejected.
- Verification: build green; export downloads and delete works against a throwaway account on the preview (do **not** delete the shared `test@nexuswork.app` demo account).

## System-Wide Impact

- Touches the shared `profiles` table and its RLS (additive). The same Supabase project backs production; the migration is safe there because production code does not read the new columns.
- Introduces the first admin-privileged destructive action in the app (account delete). It is self-service only (a user deleting their own account), gated by typed confirmation, and uses the existing `createAdminClient` seam.

## Risks & Dependencies

- The migration must be applied to the live DB for the feature to work on the preview (CLAUDE.md: migrations in the folder ≠ applied). Verify with `list_migrations` before/after.
- `SUPABASE_SERVICE_ROLE_KEY` must be set in the preview env (it already is — listening/speaking use the admin client). Without it, delete degrades to a friendly error, the rest still works.
- Account delete is irreversible; the typed-email gate is the safeguard. Never run it against the shared demo account.

## Scope Boundaries

- In scope: the foundational profile store, the settings hub UI, and account management (password, sign-out-all, export, delete).
- Deferred to follow-up: change-email flow (confirm-email round trip); billing/subscription management; accessibility prefs (text size, dyslexia font, low-bandwidth) and notification/email prefs (Phase 8); consuming the stored preferences in the listening player (Phase 0/1) and study planner (Phase 3).
