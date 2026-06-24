---
title: "feat: Phase 7 — Teacher / classroom (multi-tenant)"
type: feat
status: completed
date: 2026-06-24
plan_depth: deep
---

# feat: Phase 7 — Teacher / classroom (multi-tenant)

## Summary

Phase 7 of the roadmap: the teacher/classroom theme. It introduces the app's **first
multi-tenant data model and cross-user RLS** — until now every table is strictly single-user
(`auth.uid() = user_id`). A teacher can create classes with join codes, students join by
code, and the teacher gets **read-only** access to their own students' attempts, diagnostics,
gradebook, and a class weak-area view, plus the ability to assign homework and custom/print
tests. Everything reuses the existing renderers (score report, diagnostics, custom-test
builder, PDF print, graders); the genuinely new work is the data model + the RLS that lets a
teacher read only their own students' rows without weakening any existing single-user policy.

Delivered in three phases so the safe minimal slice ships first (the roadmap's "ship
read-only minimal first" risk-killer):
- **Phase A — Foundation:** teacher capability, `classes` + `class_members`, the cross-user
  RLS, and read-only student/class attempt + diagnostics views.
- **Phase B — Gradebook + homework:** assignments with deadline + auto-lock, the auto-graded
  gradebook.
- **Phase C — Class insights + assign tests:** class weak-area dashboard, assigning a
  custom/printable test.

---

## Problem Frame

The product is single-user: a learner practices, and `history`/`profiles` are visible only to
their owner via `auth.uid() = user_id` / `auth.uid() = id` policies
([0001_init.sql](../../supabase/migrations/0001_init.sql)). There is no concept of a teacher,
a class, or one user reading another's data.

The teacher story needs exactly that — one user (teacher) reading many other users'
(students') attempts and progress — which is the single most security-sensitive change in
the codebase. Done wrong, RLS leaks one student's data to the wrong teacher or to other
students. Done right, it's additive: teachers get a read-only window into **only** their own
students, and every existing single-user guarantee is untouched.

The good news (and why this is ~1 week, not a rebuild): the **presentation layer already
exists and is source-agnostic**. The Phase-2 `ScoreReport` takes a plain `ScoreReportSkill[]`
(not a query), `getDiagnostics`/`diagnosticSkillForPart` compute from any set of `history`
rows, the custom-test builder + PDF print route exist, and grading is automatic. So teacher
features are mostly: a new data model, the RLS to scope it, and thin server actions/pages
that feed the existing renderers a *student's* (or class's) rows instead of the viewer's own.

---

## Requirements

| ID | Requirement |
|----|-------------|
| R1 | A user becomes a teacher by creating a class (sets `profiles.role = 'teacher'`); teacher and student capabilities coexist on one account (a teacher can still practice). |
| R2 | A teacher can create classes, each with a unique, rotatable join code, and view each class's roster. |
| R3 | A student joins a class by entering a valid join code (creates a membership); invalid codes are rejected; a student can be in multiple classes; joining is idempotent (re-entering a code they're already in is a no-op, not a duplicate). |
| R4 | A teacher can view, **read-only**, the attempts (`history`) and diagnostics of students in their own classes, reusing the existing score report + diagnostics. |
| R5 | **Cross-tenant isolation (load-bearing).** A teacher can read a row only if the row's owner is a member of a class that teacher owns; a teacher can never read a non-student's data; a student can never read another student's or any teacher's data; existing single-user RLS is unweakened. |
| R6 | A teacher can assign homework (an exam + part, optional deadline) to a class; after the deadline the assignment auto-locks (no new submissions accepted); submissions are auto-graded via existing scoring. |
| R7 | A teacher sees an auto-graded gradebook (students × assignments) for a class, reusing the score-renderer. |
| R8 | A teacher sees a class weak-area dashboard aggregating diagnostics across class members. |
| R9 | A teacher can assign a custom/printable test (reusing the Phase-5 builder + PDF) to a class. |
| R10 | Teacher access to student data is **SELECT-only** — no teacher can INSERT/UPDATE/DELETE a student's `history` or `profile`. The `profiles.role` column is **not self-writable** — a student cannot make themselves a teacher (privilege-escalation lock). |
| R11 | All teacher/student UI strings ship in en/ro/es/fr and pass `npm run i18n:check`; `npx tsc --noEmit` + `npm run build` stay green; every migration is applied to the live DB and RLS is verified with cross-tenant probes before any UI relies on it. |
| R12 | Joining a class shows a one-time disclosure of what the teacher can see and records consent; a student can leave a class, which immediately revokes the teacher's live read (past gradebook entries persist). Teacher reads of a student's `profile` never expose `email`/`native_language`/`preferences`. |
| R13 | A student submits a given assignment **once** (re-submit rejected); the gradebook cell for each student × assignment is therefore unambiguous, and homework counts only when launched via the assignment link. |

---

## Scope Boundaries

**In scope:** all six Phase-7 roadmap items — minimal teacher mode, classes + join codes,
auto-graded gradebook, homework with deadline + auto-lock, class weak-area dashboard, assign
custom/printable test.

### Deferred to Follow-Up Work
- **Phase 8** items: shareable read-only progress links, Anki/CSV export, email digest,
  iCal, low-bandwidth/dyslexia modes, the onboarding walkthrough.
- **Teacher ↔ student messaging / comments / feedback notes** on attempts.
- **Manual grade override / re-grade** by the teacher (grading stays automatic).
- **Co-teachers / multiple teachers per class**, school/org tier above classes.
- **Student-facing "my teacher can see this" consent UX** beyond the implicit act of joining
  with a code (note as a privacy follow-up).

### Out of scope
- Changing any existing single-user behavior, the generation/scoring/audio pipelines, or
  existing RLS policies (new policies are strictly additive).
- A separate teacher signup flow or teacher-only accounts (role is a capability, not an
  account type).

---

## Key Technical Decisions

**KTD1 — Teacher is a capability (`profiles.role`), not a separate account type — and the
role column is NOT self-writable (P0 fix).** Add `role text not null default 'student' check
(role in ('student','teacher'))` to `profiles`. Teacher and student coexist (the role only
gates the teacher UI; it never removes practice features). This avoids a second signup flow
and lets the existing `on_auth_user_created` trigger keep working (new users default to
`student`). **Critical:** the existing `profiles` UPDATE policy is `auth.uid() = id`, so a
student could otherwise `update profiles set role='teacher'` on their own row and instantly
gain the teacher cross-user read policies — a full privilege escalation. So `role` must be
**unwritable through the normal update path**: "Create a class" flips the role via a
`security definer` function `become_teacher()` (or the class-insert trigger), and the
`profiles` UPDATE policy gets a `with check (role = (select role from profiles where id =
auth.uid()))` clause (role unchanged) — or a column-level `revoke update (role)` from
`authenticated`. The role is never settable by a client-supplied value. (User-confirmed
onboarding model; the self-write lock is a doc-review P0 fix.)

**KTD2 — Cross-user reads via a `security definer` membership helper + additive SELECT
policies.** A teacher reading student `history`/`profiles` cannot use a plain subquery against
`class_members` in the policy (RLS-on-RLS recursion + performance). Instead define a
`security definer` SQL function (locked `search_path = public`, owned by a non-superuser
migration role) e.g. `public.is_my_student(student uuid) returns boolean` that checks "does a
class owned by `auth.uid()` contain `student` as a member", bypassing RLS internally. Then
**additive** SELECT policies. Postgres OR-combines policies for the same command, so the
effective rule becomes `own OR is-my-student`. The existing "own" policies are **not touched**
(R5). No teacher policy is added for INSERT/UPDATE/DELETE on student data (R10). Two reads,
deliberately scoped differently (see KTD8 for the read-scope decision):
- **`history`** — `using (public.is_my_student(user_id))`. This exposes a joined student's
  whole history to their teacher (KTD8 makes this an explicit, disclosed decision). The
  **gradebook** read additionally keys off assignment ownership so grades survive student
  removal (KTD8/U7).
- **`profiles`** — teachers must NOT read a student's `email`/`native_language`/`preferences`
  (PII leak). Expose only `display_name` (+ `cefr_level`, `target_exam`) via a column-scoped
  path: a `security definer` view `public.teacher_student_card` (selecting just those columns)
  granted to `authenticated`, rather than a table-level SELECT policy on `profiles`. This
  survives future `profiles` column additions without re-widening exposure.

**KTD3 — The new tables carry their own tight RLS.** `classes` (owner = `teacher_id`):
teacher CRUD own classes; a member can SELECT a class they belong to (to see its name).
`class_members`: the class's teacher can SELECT/DELETE memberships of their classes; a student
can SELECT/INSERT/DELETE **their own** membership (join/leave). `assignments` (Phase B): the
class's teacher CRUDs; class members SELECT. All membership checks that would recurse use the
`security definer` helper(s).

**KTD4 — Reuse the source-agnostic *renderers*; extract the diagnostics aggregation (the
`getDiagnostics` action is viewer-coupled).** `ScoreReport` (takes a plain `ScoreReportSkill[]`)
and `diagnosticSkillForPart` (a pure `part → skill` map) are genuinely source-agnostic and
reused directly. **But `getDiagnostics()` in [src/actions/diagnostics.ts](../../src/actions/diagnostics.ts)
is NOT** — it takes no arguments, reads `supabase.auth.getClaims()`, and hardcodes
`.eq("user_id", <caller>)`, so a teacher calling it gets *their own* diagnostics, never the
student's (a silent wrong-data bug, not a leak). So U4/U8 must first **extract the pure
aggregation body of `getDiagnostics` into `computeDiagnostics(rows, targetExam, cefrLevel)`**
(a function over an explicit `history` row set), then have both the existing
`getDiagnostics()` (passing the viewer's rows) and the new teacher paths (passing a student's
/ a class's RLS-scoped rows) call it. The teacher pages are thin data adapters *over that
extracted helper* — the extraction is real, budgeted work, not free reuse.

**KTD5 — Homework is a normal attempt tagged with an assignment, launched only from a
dedicated assignment link.** Add a nullable `assignment_id uuid references assignments(id) on
delete set null` to `history`. A normal practice attempt has `null`; an assigned attempt
carries the id. Submissions are auto-graded by the existing scoring; **no new submission/grade
pipeline.** The genuinely new mechanics (each a doc-review fix):
- **Tagging only via a dedicated launch path.** Because an assignment is just `(exam, part)`,
  a student doing that part through the normal selector would submit *untagged* and it would
  never count. So homework is launched **only** from `/classes/[classId]/assignment/[assignmentId]`
  (or the `AssignmentList` action), which threads `assignmentId` through the
  page → `PracticeSession` → submit action → `persistAttempt`. The assignment link is the
  authoritative path; `AssignmentList` is the obvious entry.
- **Explicit submit hook.** `submitAttemptAction` currently takes `{exercise, userAnswers,
  elapsedSec}` (no assignment field). Extend its input with an optional `assignmentId`; before
  persisting, read `assignments.deadline` (the class-member SELECT policy on `assignments`
  permits this) and **reject when `now() > deadline`** server-side (the auto-lock — never the
  client clock); pass `assignmentId` into `persistAttempt` to stamp the column. `deadline` is
  stored/compared in **UTC**; the teacher picks it in their locale (converted on input), the
  student sees it in theirs; the locked/open affordance derives from a server timestamp, and a
  past-deadline submit returns a friendly "this closed at <time>".
- **One attempt per assignment.** A unique partial index `history (assignment_id, user_id)
  where assignment_id is not null` enforces one submission per student per assignment (a
  re-submit is rejected), so the gradebook cell is unambiguous. (If re-attempts are wanted
  instead, the gradebook defines the cell as "latest" explicitly — default is one-attempt.)
- **Gradebook reads key off assignment ownership, not current membership.** The gradebook
  (U7) reads `history` where `assignment_id` belongs to an assignment in a class the teacher
  owns — so a removed student's past grades survive, and a class delete is the only thing that
  can drop them (see class-delete policy in KTD8).

**KTD6 — Live migrations, RLS-probe-verified before UI.** Per the project pattern, each
migration is applied to the live shared DB via the Supabase MCP `apply_migration` and verified
with `list_migrations` + `execute_sql` probes. **Critically, the cross-tenant RLS is verified
with explicit negative probes (teacher A cannot read teacher B's students) before any teacher
UI is wired** — RLS is the leak surface, and `tsc`/build cannot catch a policy mistake.

**KTD7 — Join codes are unique, rotatable, hardened against enumeration + injection.** A
`join_code` column (unique) on `classes`, generated as a random **8-char** unambiguous base32
string (~41 bits; avoid `0/O`, `1/I/L`) with a DB-level `check (join_code ~ '^[A-Z2-9]{8}$')`.
Rotating regenerates it (old code stops working). `join_class_by_code(p_code text)` is a
`security definer` function (so a student needn't pre-read `classes`) and MUST be **fully
parameterized static SQL** (`select id from classes where join_code = p_code` — never `EXECUTE`
/ string-concat, to close the injection vector), with **`set search_path = public, pg_catalog`**.
It returns the **same generic "not found" result** whether the code is invalid or the join is
disallowed (constant-time, no existence/teacher oracle), and is **rate-limited** per
`auth.uid()` (reuse the `api_usage`/rate-limit pattern; e.g. ≤5 attempts/hour) so codes can't
be brute-forced. Idempotency is structural: a unique constraint on `class_members (class_id,
student_id)` makes a double-join a no-op even under a race.

**KTD8 — Teacher read scope is an EXPLICIT, disclosed decision; class deletion is soft.**
Two decisions the doc-review surfaced as previously-implicit:
- **What a teacher sees.** A teacher sees a joined student's **full history + diagnostics**
  (not only assigned work) — this is the deliberate, simplest "read-only window" choice (the
  roadmap's "view of a student's attempts"). Because it exposes pre-join solo practice, the
  **join flow shows a one-time disclosure** ("By joining, <teacher/class> can see your
  practice scores and progress"), recorded as `class_members.consent_at`, and the app surfaces
  an in-product "what your teacher can see" note. A student can **leave** a class (delete their
  membership), which immediately revokes the teacher's live read (the `is_my_student` check
  flips false). The **gradebook** is the exception that keys off assignment ownership (KTD5) so
  past grades survive both leaving and removal.
- **Class deletion is soft (archive), not hard.** A hard delete would cascade
  `assignments` → `on delete set null` on `history.assignment_id` → silently wipe the
  gradebook. So `classes` carries `archived_at` (soft-delete); archiving hides the class +
  stops new joins/submissions but preserves assignments, memberships, and the gradebook.
  `class_members` and `assignments` FK their `class_id`/`student_id` with `on delete cascade`
  for the genuine account-deletion path only (a deleted *user* cascades cleanly).
- **Aggregate views are teacher-only.** The gradebook (U7) and class weak-area dashboard (U8)
  are never student-readable; no cross-user SELECT grants a student peer data (R5), avoiding
  small-class de-anonymization.

---

## High-Level Technical Design

### Data model (new + touched)

```mermaid
erDiagram
    profiles ||--o{ classes : "teacher owns"
    classes ||--o{ class_members : "has"
    profiles ||--o{ class_members : "student in"
    classes ||--o{ assignments : "has"
    assignments ||--o{ history : "tagged by"
    profiles ||--o{ history : "owns"

    profiles {
        uuid id PK
        text role "student|teacher (NEW, default student)"
    }
    classes {
        uuid id PK
        uuid teacher_id FK
        text name
        text join_code UK "rotatable, 8-char"
        timestamptz archived_at "soft-delete (nullable)"
        timestamptz created_at
    }
    class_members {
        uuid id PK
        uuid class_id FK
        uuid student_id FK
        timestamptz consent_at "join-time disclosure"
        timestamptz joined_at
        unique class_id_student_id "idempotent join"
    }
    assignments {
        uuid id PK
        uuid class_id FK
        text exam
        text part
        uuid custom_test_id FK "nullable (Phase C)"
        timestamptz deadline "nullable"
        timestamptz created_at
    }
    history {
        uuid id PK
        uuid user_id FK
        uuid assignment_id FK "nullable (NEW)"
    }
```

### Cross-tenant read decision (the R5 guarantee)

```mermaid
flowchart TD
    Q[SELECT on history/profiles row R by user U] --> OWN{auth.uid == R.owner?}
    OWN -- yes --> ALLOW[allow — existing own-policy]
    OWN -- no --> HELPER{is_my_student R.owner ?\nsecurity-definer: a class owned by\nauth.uid contains R.owner}
    HELPER -- yes --> ALLOWT[allow — teacher read-only]
    HELPER -- no --> DENY[deny — RLS returns 0 rows]
```

INSERT/UPDATE/DELETE never reach the teacher branch — only the existing own-policies apply, so
teachers are read-only on student data (R10).

### Phase dependency graph

```mermaid
flowchart TD
    subgraph A["Phase A — Foundation"]
        U1[U1 Data model + RLS migration]
        U2[U2 Class mgmt actions + become-teacher]
        U3[U3 Student join flow]
        U4[U4 Teacher UI: roster + read-only student views]
    end
    subgraph B["Phase B — Gradebook + homework"]
        U5[U5 Assignments model + history.assignment_id]
        U6[U6 Assign homework + deadline auto-lock]
        U7[U7 Auto-graded gradebook]
    end
    subgraph C["Phase C — Class insights + assign tests"]
        U8[U8 Class weak-area dashboard]
        U9[U9 Assign custom / printable test]
    end
    U1 --> U2 --> U3 --> U4
    U4 --> U5 --> U6 --> U7
    U4 --> U8
    U5 --> U9
```

---

## Implementation Units

### Phase A — Foundation (read-only minimal, ship first)

### U1. Multi-tenant data model + cross-user RLS migration

**Goal:** The keystone — the new tables, the `profiles.role` column, the `security definer`
membership helper, and the additive cross-user SELECT policies, all RLS-probe-verified.

**Requirements:** R1, R2, R3, R5, R10.

**Dependencies:** none.

**Files:**
- `supabase/migrations/0030_teacher_classroom.sql` (new):
  - `alter table profiles add column role …`; **the `profiles` UPDATE policy gains a
    `with check` that pins `role` unchanged** (or `revoke update (role)` from `authenticated`)
    so role is not self-writable (KTD1/R10); a `security definer become_teacher()` is the only
    role→teacher path.
  - `create table classes …` (incl. `join_code` + its `check` regex, `archived_at` for
    soft-delete — KTD8); `create table class_members …` (incl. `consent_at`, `unique (class_id,
    student_id)`).
  - `security definer` helpers (locked `search_path`, non-superuser owner): `is_my_student(uuid)`,
    the parameterized rate-limited `join_class_by_code(text)` (KTD7), `become_teacher()`.
  - The **column-scoped teacher profile view** `teacher_student_card` (display_name, cefr_level,
    target_exam only — no email/PII) granted to `authenticated` (KTD2/R12), instead of a
    table-level teacher SELECT on `profiles`.
  - RLS enable + tight policies on `classes`/`class_members`; the additive `history` SELECT
    policy `using (is_my_student(user_id))`.
  - Indexes: `class_members (student_id)`, `(class_id)`, `classes (teacher_id)`.
- Applied live via Supabase MCP `apply_migration` (project `sixsfvbsfkokukszmoyt`), verified
  with `list_migrations` + `execute_sql` probes, including a **`pg_policies` snapshot of
  `history`/`profiles` before and after** to prove the change is purely additive (existing
  policies byte-unchanged).

**Approach:** Per KTD2/KTD3/KTD6. Additive only — do not alter existing policies. Lock the
helper's `search_path = public`. Index `class_members (student_id)` and `(class_id)` and
`classes (teacher_id)` for the policy subqueries. Apply, then run the negative probes before
anything consumes it.

**Execution note:** Verify RLS with explicit cross-tenant probes (below) **before** U2-U4
build on it — a policy leak is invisible to `tsc`/build.

**Patterns to follow:** the existing RLS in [0001_init.sql](../../supabase/migrations/0001_init.sql);
the `security definer set search_path = public` style of `handle_new_user()`; the live-apply +
`pg_get_constraintdef`/`execute_sql` verification pattern used across the exam migrations.

**Test scenarios (SQL probes — no test runner; run as the relevant `auth.uid()` via the
Supabase MCP / `set local request.jwt.claims`):**
- Covers R5. Teacher T1 owns class C1 with student S1; teacher T2 owns class C2 with student
  S2. As T1: `select` on S1's `history` returns S1's rows; `select` on S2's `history` returns
  **0 rows**. As T2 the mirror holds.
- Covers R5. As student S1: `select` on S2's `history` and on T1's `profiles` both return
  **0 rows**; S1 still sees their own history (own-policy intact).
- Covers R10. As T1: `update`/`delete` on S1's `history` row affects **0 rows** (no teacher
  write policy); `insert` into S1's history as T1 is rejected.
- Covers R3. `join_class_by_code('<C1 code>')` as S3 inserts one `class_members` row; calling
  it again is a no-op (no duplicate); an invalid code inserts nothing and signals not-found.
- Covers R1. A fresh user from the `on_auth_user_created` trigger has `role = 'student'`;
  `become_teacher()` / creating a class sets it to `'teacher'`.
- Covers R10 (P0 — role escalation). As student S1: `update profiles set role='teacher' where
  id = auth.uid()` is **rejected / affects 0 rows** (the `with check`/REVOKE blocks it); S1
  cannot read any other student's history afterward.
- Covers R12 (PII). As T1 reading S1's profile via `teacher_student_card`: `email`,
  `native_language`, `preferences` are **not selectable**; only display_name/cefr_level/
  target_exam are.
- Covers R5 (dual role). User X is teacher of C1 **and** student in T2's class C2: T2 can read
  X's history; X cannot read T2's other students; joining C2 does **not** flip X's role back to
  student; X's C1 gradebook (U7) aggregates only C1-tagged work, not X's C2 homework.
- Covers R12 (leave). After S1 deletes their C1 membership, T1's `select` on S1's history
  returns **0 rows** (live read revoked).
- Covers R5/KTD7. `join_class_by_code('''; drop table classes; --')` neither errors-out
  destructively nor mutates anything (parameterized); an invalid and a disallowed code return
  the **same** generic not-found (no oracle); >N calls/hour are rate-limited.
- Existing single-user behavior unchanged: a normal user with no teacher/membership reads
  exactly their own history as before.

**Verification:** `list_migrations` shows 0030 applied; every probe above passes (especially
the cross-tenant 0-row reads); no existing policy was modified (diff the policy list).

---

### U2. Class management actions + become-a-teacher

**Goal:** Server actions for a teacher to create/list classes, rotate the join code, and view
the roster; creating the first class grants the teacher role.

**Requirements:** R1, R2.

**Dependencies:** U1.

**Files:**
- `src/actions/classes.ts` (new) — `createClassAction` (Zod-validated name; inserts a class
  with a generated `join_code`; sets caller `profiles.role = 'teacher'`), `listClassesAction`,
  `rotateJoinCodeAction`, `getRosterAction` (class members + display names), all re-checking
  `supabase.auth.getUser()`/`getClaims()` and RLS-scoped.
- `src/lib/classroom/joinCode.ts` (new) — code generator (base32, unambiguous, length const).
- `src/lib/classroom/types.ts` (new) — Zod schemas + `ClassRow`/`RosterRow` types.

**Approach:** Mirror the existing server-action conventions
([src/actions/practice.ts](../../src/actions/practice.ts), the auth re-check + Zod pattern).
The role flip happens in `createClassAction` (a single `update profiles set role='teacher'
where id = auth.uid()`). RLS on `classes`/`class_members` (U1) enforces ownership; actions
never use the service-role key (no RLS bypass) except where a `security definer` helper is
explicitly required.

**Patterns to follow:** [src/actions/practice.ts](../../src/actions/practice.ts) (auth +
Zod), the Phase-0b `updateProfileAction` (profile upsert), the `createClient()` server client.

**Test scenarios:**
- Covers R1/R2. `createClassAction({name})` as a fresh user creates a class with a non-empty
  unique `join_code` and flips the caller to `role='teacher'`; `listClassesAction` returns it.
- Covers R2. `rotateJoinCodeAction(classId)` changes the code; the old code no longer joins
  (paired with U3).
- Edge: creating a class with an empty/oversized name is rejected by Zod.
- Error: `rotateJoinCodeAction`/`getRosterAction` on a class the caller does not own returns
  no rows / is rejected (RLS scopes it).
- `getRosterAction` returns the member list with display names for an owned class only.

**Verification:** Actions compile + run; a created class appears in the roster; role flips;
ownership scoping holds (a second teacher can't rotate/read the first's class).

---

### U3. Student join flow

**Goal:** A student enters a join code and is added to the class.

**Requirements:** R3.

**Dependencies:** U1, U2.

**Files:**
- `src/actions/classes.ts` (extend) — `joinClassAction(code)` calling the `join_class_by_code`
  `security definer` helper; `leaveClassAction(classId)`; `myClassesAction` (classes the
  caller is a member of).
- `src/components/classroom/JoinClassForm.tsx` (new, client) — code input + submit.
- The join form is surfaced in the student section of `src/app/(app)/classes/page.tsx` (the
  committed surface, built in U4) — so Phase A ships as U1-U4, with U3 providing the
  action + form and a join-time consent disclosure (KTD8/R12).
- `messages/<locale>/*.json` — join flow strings (R11).

**Approach:** Joining must work without the student having prior read access to `classes`
(they only know the code), so it routes through the `security definer` `join_class_by_code`
helper (U1), which looks up the class by code and inserts the membership for `auth.uid()`,
idempotently. Invalid code → a friendly "class not found" result, not an error page.

**Patterns to follow:** the existing client-form → server-action submit pattern
([src/components/SettingsForm.tsx](../../src/components/SettingsForm.tsx)); i18n catalog +
`npm run i18n:check`.

**Test scenarios:**
- Covers R3. Entering a valid code adds the caller to the class (one `class_members` row);
  the class appears in `myClassesAction`.
- Covers R3. Re-entering a code the student already joined is a no-op (no duplicate row).
- Error: an unknown/rotated-away code returns "class not found"; an empty code is rejected.
- Covers R11. New strings present in all four locales; `i18n:check` passes.
- Integration: after joining, the teacher's `getRosterAction` (U2) now lists this student.

**Verification:** Join → roster reflects it; invalid code handled gracefully; i18n green.

---

### U4. Teacher UI — classes, roster, read-only student views

**Goal:** The teacher-facing surface: list classes, open a class roster, and view a student's
attempts + diagnostics read-only (reusing existing renderers). Role-gated nav.

**Requirements:** R4, R11.

**Dependencies:** U2, U3.

**Files:**
- `src/app/(app)/classes/page.tsx` (new) — teacher: class list + create form; student: joined
  classes + join form (the unified classroom entry).
- `src/app/(app)/classes/[classId]/page.tsx` (new) — roster (read-only) with per-student
  links.
- `src/app/(app)/classes/[classId]/student/[studentId]/page.tsx` (new) — a student's attempts
  + diagnostics, **read-only**, reusing `ScoreReport` + the Phase-2 diagnostics over that
  student's `history` (RLS returns the rows because the teacher owns a class with that
  student).
- `src/app/(app)/layout.tsx` (modify) — add a role-gated "Classes" nav entry (read
  `profiles.role`); thread the localized label.
- `src/lib/classroom/studentView.ts` (new) — server helper: load a student's history (RLS
  scopes it) and shape it for `ScoreReport`/diagnostics.
- `messages/<locale>/*.json` + a new `classroom` i18n namespace registered in
  [src/i18n/config.ts](../../src/i18n/config.ts) (R11).

**Approach:** KTD4 — **first extract `computeDiagnostics(rows, targetExam, cefrLevel)` out of
`getDiagnostics()`** (which is viewer-coupled and cannot be reused as-is), then feed it a
student's RLS-scoped rows; `ScoreReport` + `diagnosticSkillForPart` are reused directly. The
teacher pages are server components reading via RLS-scoped queries (no service key). The
student-view page must be **read-only** (no submit/retry controls) and reflects the student's
full history per KTD8 (the join-time disclosure covers it). Add the `classroom` namespace once
(per the i18n-namespace pattern); the bottom tab bar / nav stays content-agnostic. The
combined `classes/page.tsx` is the committed surface for both the teacher class list and the
student join form (U3), so Phase A's shippable boundary is **U1-U4** (not U1-U3).

**Patterns to follow:** the Phase-2 diagnostics page
([dashboard/diagnostics/page.tsx](<../../src/app/(app)/dashboard/diagnostics/page.tsx>)) and
`ScoreReport`; the `(app)` layout nav-link threading; the `pwa`-namespace addition (config +
4 catalogs + request.ts merge) as the i18n-namespace template.

**Test scenarios:**
- Covers R4. As a teacher, opening `/classes/[classId]/student/[studentId]` for an own-class
  student renders their score report + diagnostics; the same URL for a non-student 404s / shows
  empty (RLS returns no rows).
- Covers R4/R10. The student view has no submit/retry/delete affordances (read-only).
- Covers R11. The "Classes" nav entry shows only for `role='teacher'` … and the student
  classroom entry (join) shows for everyone; labels localized in 4 locales; `i18n:check` green.
- A teacher with no classes sees an empty-state + create form; a student with no classes sees
  the join form.

**Verification:** End-to-end on the preview: teacher creates class → student joins → teacher
opens the student's read-only diagnostics; cross-class access is blocked; build + i18n green.

---

### Phase B — Gradebook + homework

### U5. Assignments data model + `history.assignment_id`

**Goal:** The schema for homework: an `assignments` table and a nullable tag on `history`.

**Requirements:** R6, R7.

**Dependencies:** U4 (foundation in place).

**Files:**
- `supabase/migrations/0031_assignments.sql` (new):
  - `create table assignments (id, class_id uuid references classes(id) on delete cascade,
    exam, part, custom_test_id uuid references custom_tests(id) null, deadline timestamptz null,
    created_at)`. (Class hard-delete cascades assignments only on genuine deletion; normal
    "remove a class" is the KTD8 soft-delete `archived_at`, which preserves them.)
  - `alter table history add column assignment_id uuid references assignments(id) on delete set
    null`; **unique partial index `history (assignment_id, user_id) where assignment_id is not
    null`** (one attempt per assignment — R13); index `history (assignment_id)`.
  - RLS on `assignments`: class teacher CRUD own; class members SELECT (via the U1 helper).
  - **Additive SELECT policy on `custom_tests`** so a student can read a custom test assigned
    to their class — a new `security definer is_assigned_to_me(custom_test_id uuid)` helper +
    `using (is_assigned_to_me(id))` (the existing `custom_tests` policy is owner-only, so
    without this a student launching an assigned custom test gets an RLS-blocked empty row →
    silent fail). Lands here, with the `custom_test_id` FK.
  - Applied live + verified (KTD6), including the `custom_tests` student-read probe.

**Approach:** Additive. `assignment_id` is nullable so all existing history is valid and
normal practice is unaffected. The `exam`/`part` columns mirror the values a generated
exercise uses (the assignment says "do FCE reading_part5"); `custom_test_id` (nullable) wires
Phase C.

**Test scenarios (SQL probes):**
- Covers R6/R5. A class teacher can insert/select `assignments` for their class; a different
  teacher cannot; class members can SELECT their class's assignments but not insert.
- Existing history rows have `assignment_id = null` and read exactly as before.
- `on delete set null`: deleting an assignment nulls the tag on its history rows (the
  attempts survive as normal practice).
- Covers R9/R5 (custom_tests read). As a class member, `select` on a `custom_tests` row
  assigned to their class returns **1 row** (via `is_assigned_to_me`); as a non-member it
  returns **0 rows**; the owner-only policy is otherwise unchanged.
- Covers R13. A second insert into `history` with the same `(assignment_id, user_id)` is
  rejected by the unique partial index.
- KTD8: archiving a class (`archived_at`) preserves its assignments + the `assignment_id`
  tags (gradebook survives); only a genuine class hard-delete cascades them.

**Verification:** `list_migrations` shows 0031; probes pass; normal practice/history
unaffected.

---

### U6. Assign homework + deadline auto-lock

**Goal:** A teacher assigns homework to a class; students see and do it; submissions tag the
assignment and are auto-graded; after the deadline the assignment auto-locks.

**Requirements:** R6, R10, R11.

**Dependencies:** U5.

**Files:**
- `src/actions/assignments.ts` (new) — `createAssignmentAction` (class + exam/part + optional
  deadline), `listClassAssignmentsAction`, `myAssignmentsAction` (a student's assigned work
  across classes).
- `src/lib/exercises/persistAttempt.ts` (modify) — accept an optional `assignmentId` and stamp
  it on the inserted history row.
- The assigned-practice route + submit path (modify) — carry `assignmentId` through to
  `persistAttempt`; **before accepting a submission, reject when `now() > deadline`** (the
  auto-lock gate).
- `src/components/classroom/AssignmentList.tsx` (new) — student's assigned-work list (status:
  todo / submitted / locked).
- `messages/<locale>/*.json` (R11).

**Approach:** KTD5 — a homework submission is a normal attempt with `assignment_id` set;
auto-grading is the existing scoring. Concrete plumbing (the doc-review made these explicit):
- Homework is launched **only** from a dedicated route `src/app/(app)/classes/[classId]/assignment/[assignmentId]/page.tsx`
  that threads `assignmentId` → `PracticeSession` → `submitAttemptAction` → `persistAttempt`.
  Doing the same part via the normal selector stays untagged and does **not** count — the
  `AssignmentList` link is the authoritative path.
- `submitAttemptAction` gains an optional `assignmentId`; before persisting it reads
  `assignments.deadline` and **rejects when `now() > deadline`** server-side (the auto-lock),
  then passes `assignmentId` to `persistAttempt` to stamp it. The one-attempt unique index
  (U5) rejects a second submission.
- `deadline` is UTC; the teacher picks it in their locale (converted on input), the student
  sees it in theirs; the open/locked affordance derives from a **server** timestamp, and a
  past-deadline submit returns a friendly "this closed at &lt;time&gt;" rather than relying on
  the client clock.

**Patterns to follow:** the mock/session "deadline" pattern from Phase 5
([src/components/mock/MockRunner.tsx](../../src/components/mock/MockRunner.tsx) +
server-stamped `deadlineAt`); `persistAttempt` ([persistAttempt.ts](../../src/lib/exercises/persistAttempt.ts)).

**Test scenarios:**
- Covers R6. A teacher assigns FCE reading_part5 with a deadline; the student sees it in
  `myAssignmentsAction`; doing it writes a history row with the `assignment_id` set, auto-graded.
- Covers R6 (auto-lock). Submitting after `deadline` is rejected server-side (0 new rows);
  before the deadline succeeds; a null deadline never locks.
- Covers R10. A teacher cannot submit on a student's behalf (no write access to student
  history; the assigned attempt is created by the student).
- Edge: an assignment for a class the student is not in is not listed/doable.
- Covers R11. New strings in 4 locales; `i18n:check` green.

**Verification:** Assign → student does it → it's tagged + graded; past-deadline submit
blocked; build + i18n green.

---

### U7. Auto-graded gradebook

**Goal:** A teacher sees a students × assignments grid of auto-graded results for a class.

**Requirements:** R7.

**Dependencies:** U6.

**Files:**
- `src/lib/classroom/gradebook.ts` (new) — server aggregation: for a class, join `class_members`
  × `assignments` × `history` (on `assignment_id` + `user_id`) into a `{student, assignment,
  score/max | not-submitted}` matrix.
- `src/app/(app)/classes/[classId]/gradebook/page.tsx` (new) — render the matrix (reuse the
  score-renderer / a simple responsive table; mobile `overflow-x-auto` per the recent mobile work).
- `messages/<locale>/*.json` (R11).

**Approach:** Pure read/aggregation. The gradebook reads `history` rows whose `assignment_id`
belongs to an assignment in a class the teacher owns — **keyed off assignment ownership, not
current membership** (KTD5/KTD8) — so a student who later leaves or is removed keeps their past
grades in the teacher's view. By R13 there is exactly one attempt per `(assignment_id,
user_id)`, so each cell is unambiguous: graded score (from history), "not submitted", or
"missed" (no submission + past deadline). The gradebook is **teacher-only** (never
student-readable). Reuse the score formatting helpers; no new grading.

**Patterns to follow:** the Phase-2 diagnostics aggregation + `ScoreReport`; the completed-
papers table responsive pattern ([CompletedPapersTable.tsx](../../src/components/diagnostics/CompletedPapersTable.tsx)).

**Test scenarios:**
- Covers R7. A class with 3 students × 2 assignments renders a 3×2 grid; a submitted attempt
  shows its score; a missing one shows "not submitted"; a past-deadline non-submission shows
  "missed".
- Covers R5. The gradebook for a class the caller doesn't own is inaccessible (RLS / ownership).
- Edge: an empty class or an assignment with zero submissions renders the empty states.
- Mobile: the grid scrolls horizontally on a phone (no overflow).

**Verification:** The grid matches the underlying history; ownership-scoped; responsive.

---

### Phase C — Class insights + assign tests

### U8. Class weak-area dashboard

**Goal:** A teacher sees aggregated diagnostics (weak skills/parts) across all members of a
class.

**Requirements:** R8.

**Dependencies:** U4 (teacher read access to member history — it does **not** need U7/the
gradebook; class insights aggregate `history` directly, so this can ship right after Phase A).

**Files:**
- `src/lib/classroom/classDiagnostics.ts` (new) — aggregate `getDiagnostics`-style metrics
  over the **union** of the class members' `history` (per-skill accuracy via
  `diagnosticSkillForPart`), surfacing the class's weakest areas.
- `src/app/(app)/classes/[classId]/insights/page.tsx` (new) — render with the existing
  diagnostics components (skill breakdown / readiness style).
- `messages/<locale>/*.json` (R11).

**Approach:** KTD4 — the Phase-2 skill aggregation already computes Σscore/Σmax per skill from
any `history` set; here the set is "all rows owned by members of this class" (RLS-readable by
the teacher). Reuse `diagnosticSkillForPart` + the skill-breakdown rendering; the only new code
is the union-over-members query + the class-level rollup.

**Patterns to follow:** [src/lib/diagnostics/skills.ts](../../src/lib/diagnostics/skills.ts)
(`diagnosticSkillForPart`), the diagnostics skill-breakdown component, the Phase-2 readiness
renormalization.

**Test scenarios:**
- Covers R8. A class where members are collectively weak at Listening surfaces Listening as
  the class's weakest skill; per-skill accuracy matches the members' combined history.
- Covers R5. Inaccessible for a non-owned class.
- Edge: a class with no attempts yet shows an empty/"no data" state, not a divide-by-zero.

**Verification:** Class rollup matches a hand-computed sum over members; ownership-scoped.

---

### U9. Assign a custom / printable test

**Goal:** A teacher assigns a Phase-5 custom test (and/or its printable PDF) to a class.

**Requirements:** R9, R11.

**Dependencies:** U5 (the `assignments.custom_test_id` column), U6 (assignment plumbing).

**Files:**
- `src/actions/assignments.ts` (extend) — `assignCustomTestAction(classId, customTestId,
  deadline?)` (sets `assignments.custom_test_id`); the student's assigned-work list (U6)
  already renders assignments — extend it to launch a custom-test assignment.
- The print/worksheet route (verify access) — a teacher generating a printable for an assigned
  custom test; reuse the Phase-5 PDF print route ([src/app/print/](../../src/app/print/)).
- `src/components/classroom/*` (extend) — an "Assign test" affordance in the class view that
  picks from the teacher's existing `custom_tests`.
- `messages/<locale>/*.json` (R11).

**Approach:** Reuse the Phase-5 builder + `custom_tests`/`sessions` + PDF entirely; the new
work is the assignment wiring (`custom_test_id`). **Students launch the assigned custom test
via the U5 `is_assigned_to_me` read policy** (the owner-only `custom_tests` policy alone would
RLS-block them). For printing: the teacher prints from a test they **own** (the existing
owner-gated print route works unchanged); a student printing their own assigned copy needs the
print route's data source to be readable under `is_assigned_to_me` — so **the teacher-print
path is the default** and student-print is a verify-or-defer item, not a blocker.

**Patterns to follow:** the Phase-5 custom test builder + `sessions`/`custom_tests`
([src/components/mock/CustomTestBuilder.tsx](../../src/components/mock/CustomTestBuilder.tsx)),
the print routes under [src/app/print/](../../src/app/print/).

**Test scenarios:**
- Covers R9. A teacher assigns one of their custom tests to a class with a deadline; class
  members see it as assigned work and can launch it; results land in the gradebook (U7).
- Covers R9. The printable for the assigned test renders (the teacher can Save-as-PDF).
- Covers R5. Assigning a custom test the teacher doesn't own, or to a class they don't own, is
  rejected.
- Covers R11. New strings in 4 locales; `i18n:check` green.

**Verification:** Assigned custom test is doable by students + shows in the gradebook; printable
renders; ownership-scoped; build + i18n green.

---

## Risk Analysis & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| **Role self-escalation — a student sets their own `role='teacher'`** (P0) | Medium | Critical | KTD1/R10: `role` is not self-writable (`with check` pins it / column REVOKE); only `become_teacher()` (security-definer) flips it; U1 probe asserts a student's role update is rejected. |
| **RLS leak — a teacher reads non-students' data** (the defining risk) | Medium | Critical | KTD2 additive policies + `security definer` helper; **explicit cross-tenant + dual-role negative probes in U1 before any UI** (KTD6); existing own-policies untouched (pg_policies snapshot); teacher access SELECT-only (R10); profiles read column-scoped (no PII). |
| RLS recursion / slow policies (policy subquery hits an RLS'd table) | Medium | Medium | `security definer` helper bypasses inner RLS + indexed membership columns; verify query plans on the live DB. |
| Teacher gains write access to student data | Low | Critical | No teacher INSERT/UPDATE/DELETE policy is ever added; U1 probe asserts 0-row writes. |
| Live migration not applied / drifts from committed SQL | Medium | High | KTD6: apply via Supabase MCP + `list_migrations`/`execute_sql` verify before relying on it (the documented IELTS-class "grade-then-fail-INSERT" guard generalized to "feature-then-leak"). |
| Join code guessable / collision | Low | Medium | Random base32 unambiguous code + unique constraint + rotatable (KTD7); lookup via security-definer so brute-force gets no oracle beyond exists/not. |
| Role flip surprises a user (suddenly a "teacher") | Low | Low | Role only adds the Classes UI; never removes student features (KTD1); the flip is an explicit "Create a class" action. |
| Deadline auto-lock trusts client clock | Low | Medium | Server-side `now() > deadline` gate in the submit path (KTD5/U6), never the client. |
| Student privacy: joining exposes a student's full history (incl. pre-join solo practice) to the teacher | Medium | Medium | KTD8 makes this an **explicit, disclosed** decision: a one-time join disclosure + `consent_at`, an in-app "what your teacher can see" note, and a **leave-class** action that revokes the live read. Gradebook reads key off assignment ownership so removal/leave doesn't lose grades. |
| Homework not counted: student does the part untagged via normal practice | Medium | Medium | KTD5/U6: homework launches only from the assignment link that threads `assignmentId`; the normal selector stays untagged by design; `AssignmentList` is the authoritative entry. |
| Gradebook ambiguity / loss: multiple submissions or class delete | Low | Medium | R13 one-attempt unique index; class "removal" is a soft-delete (`archived_at`, KTD8) that preserves assignments + grades; only genuine hard-delete cascades. |
| `custom_tests` RLS-blocks an assigned student (silent fail) | Medium | Medium | U5 additive `is_assigned_to_me` SELECT policy on `custom_tests` + an explicit student-read probe. |

---

## System-Wide Impact

- **Students:** gain a "join a class" capability and assigned homework; **no change** to
  solo practice, scoring, or what other students/teachers can see (R5).
- **Teachers:** a new read-only window into their own students; cannot mutate student data.
- **Existing single-user features:** untouched — every new policy is additive, every new
  column nullable, the renderers are reused source-agnostically.
- **DB:** two new migrations (0030, 0031), three new tables, two added columns
  (`profiles.role`, `history.assignment_id`), new RLS — the first multi-tenant surface; applied
  live + probe-verified (KTD6).
- **No change** to generation/scoring/audio/auth/middleware beyond the additive RLS and the
  homework deadline gate.

---

## Execution Notes

- **No test runner** — "test scenarios" are SQL/RLS probes (via the Supabase MCP), throwaway
  action runs, emulation, and `tsc`/`build`/`i18n:check`, consistent with prior phases.
- **RLS-first execution posture (U1):** apply + probe the cross-tenant isolation **before**
  building any UI on top — the leak surface is invisible to the compiler.
- **Phase A is the safe ship-first slice** (the roadmap's risk-killer). Each phase boundary is
  a sensible push: A (foundation + read-only) is a complete jury story on its own.
- **Migrations apply to the single shared DB** (backs preview + production); all changes are
  additive so production (which never reads the new tables) is unaffected — but verify the
  live constraint/policy state before relying on it.
- Standing repo rule: build locally, then commit + push the working branch (`feat/roadmap`) so
  the Vercel preview rebuilds; push per phase.

---

## Sources & Research

- **Roadmap (origin):** [docs/roadmap.md](../../docs/roadmap.md) "Phase 7 — Teacher /
  classroom" (the 6 items + "ship read-only minimal first" risk-killer).
- **Codebase (inline, no subagents):**
  [0001_init.sql](../../supabase/migrations/0001_init.sql) (the `auth.uid()=user_id` RLS +
  `handle_new_user` `security definer` trigger — the patterns U1 extends),
  [src/lib/diagnostics/skills.ts](../../src/lib/diagnostics/skills.ts) + the Phase-2
  diagnostics + `ScoreReport` (source-agnostic renderers reused by KTD4),
  [persistAttempt.ts](../../src/lib/exercises/persistAttempt.ts) (the submit path U6 extends),
  the Phase-5 custom-test builder + [src/app/print/](../../src/app/print/) (reused by U9),
  [src/i18n/config.ts](../../src/i18n/config.ts) (the namespace-add pattern for the new
  `classroom` strings).
- **Confirmed scope (AskUserQuestion):** full Phase 7, phased; teacher = a `profiles.role`
  capability granted by creating a class, not a separate account type; teacher + student
  coexist.
