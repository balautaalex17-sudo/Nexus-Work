# Privacy Policy — DRAFT (needs legal review before publishing)

> **This is not a finished legal document.** It's a factual first draft generated
> from reading the actual codebase (what data is collected, where it's stored, how
> it's deleted) so a lawyer or Alex isn't starting from a blank page. Bracketed
> `[...]` fields need a real answer before this can be published as a real
> `/privacy` page or shown to a minor's parent. See Phase 6.5 item #10 in
> [production-launch-roadmap.md](../production-launch-roadmap.md) — GDPR legal
> docs (this doc), consent flow, and minors' parental-consent handling are the
> three things gating public (not tester) launch.

## Open items before this can ship (needs Alex, not code)

- [ ] `[Company/operator legal name]`, `[registered address]`, `[contact email for
      privacy requests]` — who is the data controller.
- [ ] `[Data Protection Officer contact, if required by your jurisdiction/scale]`.
- [ ] **Minors:** the app is targeted at students (InfoEducație context implies many
      users are under 18, possibly under 16). GDPR Art. 8 requires **parental
      consent for users under 16** (or a lower age set by the member state, as low
      as 13) before processing their data based on consent. Nothing in the current
      signup flow (`src/app/(auth)/`) collects age or routes a minor to a
      parental-consent flow — **this needs a product decision + implementation**,
      not just policy text. Options: (a) require a birthdate at signup and gate
      under-16 signups behind a parent-consent step, (b) restrict signup to 16+ and
      state that in the policy/ToS, (c) something else Alex decides.
- [ ] Whether a **cookie consent banner** is needed — the app sets `NEXT_LOCALE`
      (preference) and Supabase auth cookies (strictly necessary), no third-party
      tracking/analytics cookies found in the codebase. Strictly-necessary +
      preference cookies generally don't require a consent banner under GDPR
      (only a notice), but confirm against your jurisdiction.
- [ ] Final publish location + whether it's linked from signup (it should be, with
      a checkbox, before minors-consent is solved).

## 1. What data we collect

Read directly from the schema (`supabase/migrations/`) and the actions that write
to it — not guessed:

| Category | Examples | Where it lives |
| --- | --- | --- |
| Account | email, display name, native/target language, CEFR level, exam date | `profiles` |
| Practice history | every exercise attempt, answers, AI-generated feedback, scores | `history` |
| Vocabulary/learning progress | words saved, spaced-repetition state, streaks | `word_knowledge`, `teaching_engagement` |
| Classroom (if applicable) | class membership, assignments, gradebook | `classes`, `class_members`, `assignments` |
| Audio (if you use speaking features) | short voice recordings for grading | private `speaking-recordings` Storage bucket, scoped to your account only |
| Push notifications (opt-in) | your browser's push subscription endpoint | `push_subscriptions` |
| Technical | IP-derived rate-limit counters (not stored long-term, used only to block abuse) | `auth_rate_limit`, `api_usage` |

We do **not** collect: payment/billing data (no payments feature exists yet),
precise location, contacts, or data from third-party social logins (none
integrated).

## 2. How we use it

- To run the product: generate exercises, grade your answers, track your progress,
  power spaced repetition and study-plan recommendations.
- Your practice content (answers, recordings, generated exercises) is sent to
  third-party AI providers **solely to grade or generate content for you** — see
  §3.

## 3. Third-party processors

| Provider | Purpose | Data sent |
| --- | --- | --- |
| Supabase | Database, auth, file storage | All account/practice data (this is our primary infrastructure, not a "third party" in the ordinary sense — but named for transparency) |
| OpenRouter | AI generation/grading/translation | Exercise content, your answers/essays (for grading), text to translate |
| Microsoft Azure AI Speech | Text-to-speech, speech-to-text, pronunciation scoring | Text to synthesize; your voice recordings (for speaking exercises only) |
| Vercel | Hosting | Standard request logs (IP, timestamp, path) |

`[Add: do any of these process data outside the EU? If EU users are in scope, note
the transfer mechanism (SCCs, adequacy decision, etc.) for each — needs legal
input, not something derivable from the code.]`

## 4. Your rights

Implemented in the product today (`src/actions/account.ts`), not just promised:

- **Export your data:** Settings → Account → Export (returns your data as JSON).
- **Delete your account:** Settings → Account → Delete (typed-email confirmation).
  This is a hard delete — cascades to every table listed in §1 via database foreign
  keys, verified with no orphaned rows remaining.
- **Sign out everywhere:** Settings → Account → Sign out of all devices.
- `[Right to rectification: update your profile directly in Settings for most
  fields; for anything not exposed there, contact — email TBD]`
- `[Right to object / restrict processing: contact — email TBD]`

## 5. Data retention

See [data-retention.md](data-retention.md) for the technical retention policy.
Summary: data is kept as long as your account is active; deleting your account
deletes it immediately (not a soft-delete). `[Confirm: is there any retention
requirement for classroom/teacher records after a student leaves — e.g. grade
records a school might need to keep? Currently gradebook rows persist for past
submitters per the documented design ("a student who left keeps their grades") —
decide if this needs a stated retention period or a longer-term auto-purge.]`

## 6. Security

Summarized from the actual audit (see the security section of
[production-launch-roadmap.md](../production-launch-roadmap.md) Phase 6): row-level
database access control on every table, encrypted secrets never exposed to the
browser, append-only audit logging of sensitive actions, HTTPS everywhere (HSTS
enabled). `[If you want a public-facing "we take security seriously" paragraph,
this can be lightly rewritten from the audit for a non-technical reader.]`

## 7. Children's privacy

`[This section cannot be finalized until the minors-consent product decision above
is made. Placeholder text once decided, e.g.: "If you are under 16, you may only
use Nexus Work with a parent or guardian's consent, obtained via [mechanism]."]`

## 8. Changes to this policy

`[Standard boilerplate: "We'll notify users of material changes via email/in-app
notice." — fill in once a real contact channel exists.]`

## 9. Contact

`[email TBD]`
