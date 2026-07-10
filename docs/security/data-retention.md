# Data Retention Policy

What user data Nexus Work stores, how long it is kept, and how it is deleted or
exported. Storage is a single Supabase Postgres project; every user-scoped table is
protected by RLS (`auth.uid() = user_id` or equivalent).

## What is stored

**Profile PII** (`profiles`, one row per user, created by the signup trigger):

- `email`, `display_name`
- learning profile: `native_language`, `ui_language`, `target_exam`, `exam_date`,
  `cefr_level`, `preferences` (jsonb: learn topic, content language, saved articles,
  daily save limit, etc.)

**Learning data** (all keyed by `user_id`):

- `history` — every exam/teaching attempt, including the exercise JSONB, answers,
  scores, AI feedback (writing/speaking), mistake log, explanations
- `word_knowledge` — the Personal Language Graph (saved/harvested vocabulary + SRS state)
- `teaching_sessions`, `teaching_engagement` — Learn-mode session and streak records
- `sessions`, `placement_sessions`, `study_plans`, `custom_tests` — mock sittings,
  placement results, committed study plans, user-built tests
- `push_subscriptions` — Web Push endpoints + the subscriber's timezone
- classroom tables (`classes`, `class_members`, `assignments`, …) — teacher/student links
- `pool_serves` — append-only log of which bank exercises were served to the user
- Storage: `speaking-recordings` bucket — the user's own speaking audio, under an
  `auth.uid()`-prefixed path (private, RLS)

Shared caches (`leveled_articles`, `exercise_pool`, `lemma_cache`, the public
`listening-audio` / `speaking-media` buckets) are content-addressed and contain **no
per-user data**, so they are outside retention scope.

## Current retention posture

**Data is kept until the user deletes their account.** There is no time-based
expiry, no inactivity purge, and no partial-history trimming today.

## Deletion mechanism

Account deletion (Settings → Delete account, gated by a typed-email confirmation)
calls `createAdminClient().auth.admin.deleteUser(userId)`. Every user-scoped table
has a foreign key to `auth.users` declared `ON DELETE CASCADE` — verified across all
14 user-scoped tables — so removing the auth user removes the profile, history,
word knowledge, teaching data, plans, subscriptions, classroom memberships, and
serve logs in one transaction. No orphaned rows survive.

Known gap: files in `speaking-recordings` are not automatically garbage-collected by
the FK cascade (Storage objects are not FK-linked); orphaned recordings are
inaccessible (RLS path-scoped to the deleted uid) but not physically removed.

## Data export (GDPR)

`exportDataAction` (Settings) returns the user's stored data as a JSON download —
profile plus their learning rows — satisfying the GDPR right to data portability.
The right to erasure is satisfied by the cascade delete above.

## Recommended future policy (backlog — NOT implemented)

- **Inactive-account purge**: auto-delete accounts (or at least their learning data)
  after N months of inactivity (suggested N = 24), with a warning email at N−1
  months. Requires a scheduled job + a `last_seen_at` signal.
- **Storage sweep**: a periodic job deleting `speaking-recordings` objects whose uid
  prefix no longer exists in `auth.users`.
- **Log trimming**: cap `pool_serves` per user (it is append-only and unbounded).

Until these ship, the honest statement to users is: "we keep your data until you
delete your account, and deletion is immediate and complete."
