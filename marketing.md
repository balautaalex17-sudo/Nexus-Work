# Nexus / examcraft — Marketing

Working doc (consolidated 2026-07-13 from the old 11-file `marketing/` folder). Edit here.

## Product & status
AI exam-prep + language-acquisition platform. Exams: Cambridge KET/PET/FCE/CAE/CPE, IELTS Academic/GT, TOEFL iBT, DELE, DELF/DALF, Goethe. Skills: Reading/Writing/Listening/Speaking/Use of English. Also: Teaching Mode (leveled news feed, Personal Language Graph, SRS, live AI conversation), mocks, diagnostics, mistake hub, drilling, study plans, multi-tenant teacher/classroom, installable PWA. UI in EN/RO/ES/FR; teaches EN/ES/FR/DE. Stack: Next.js 15 / React 19 / Supabase / OpenRouter (Haiku) / Azure Speech (F0) / Vercel. Prod: examcraft-ai.vercel.app. **Free, pre-revenue.** Solo founder (Alex, 18, RO), ~6-10 hrs/wk for marketing. Founder story = one-time press window, expires when InfoEducatie ends.

## Positioning
**One-liner:** "Free, unlimited, exam-accurate AI practice for Cambridge, IELTS, TOEFL, DELE and DELF — instant AI marking, real-voice speaking practice, explained in your own language."
**Differentiators:** free+unlimited (vs paid official/tutors) · exam-accurate formats+mark schemes (vs Duolingo) · AI-graded speaking AND writing · native-language explanations, multi-exam/language.
**Voice:** The Mentor — warm-editorial, precise, calm, encouraging, no-hype. Avoid hype/superlatives, casino gamification, fake urgency, AI-slop, over-promising scores.
**Values:** honest numbers · calm not casino · exam-accurate · accessible.
**Proof, don't claim** (show in every asset): AI marking a real writing task w/ band feedback · speaking w/ real voice + pronunciation score · instant unlimited papers · native-language explanations. Reuse one 60-90s clip everywhere. Trust is the shared objection across all personas.
**Brand system:** Fraunces (display) + system sans (body). Paper `#fdfcf8`, moss `#5D7052`, clay `#C18C5D`, navy `#183F73`. Warm/editorial + botanical + kangaroo mascot + organic blobs. CSS/IntersectionObserver motion, transform/opacity only, reduced-motion honored. Tagline: "Watch it teach you" (verify live before shipping public assets — it changes).

## Personas
Pain = Frequency×Intensity (1-10 each).

**1. Exam-year student** (primary volume; RO anchor+global). 16-19, Cambridge FCE/CAE or school cert, phone-first, no money (parent pays), night bursts, juggling with BAC. Pains: no cheap speaking/writing feedback, tutors pricey (81); papers paywalled (64); wrong answers unexplained (56); generic apps ≠ real exam (42). Objections: is AI marking accurate / is this the real format / really free or bait / who built it. Triggers: exam registered, bad mock, tutor too pricey, teacher/friend rec, "free"+"unlimited". Gathers: r/EnglishLearning, r/cambridge_exams, r/languagelearning; TikTok #fce #cambridgeexam #ielts; RO FB groups (Cambridge/examene engleza/BAC); study Discords; exam-YouTube comments. Msg: "Practice the real FCE/CAE speaking, free, instant feedback."

**2. Adult IELTS/TOEFL candidate** (highest intent, most likely to pay). 22-35, band for immigration/uni/job. Global: India/Nigeria/Philippines/MENA/LatAm/EU. Time-poor, high-stakes; retake ~$200+. Pains: expensive/slow writing+speaking feedback (81); can't tell if at target band by deadline (72); doesn't know weak sub-skill (56); official material runs out (42). Objections: predicts my real band / speaking score credible / aligned to current test. Triggers: test booked, missed band, visa/uni deadline, retake cost. Gathers: r/IELTS, r/TOEFL, r/ImmigrationCanada, r/AusVisa, IELTS FB, band-9 YouTube, Quora. Msg: "Free unlimited IELTS writing+speaking, AI-scored to a band." / "Know your weak sub-skill before test day."

**3. Teacher/tutor** (buyer+multiplier, B2B2C via classroom). Preps Cambridge/IELTS, measured by results, grades on unpaid evenings. RO/ES/global TEFL. Pains: grading writing/speaking = huge unpaid time (72); can't give enough speaking practice (64); can't see who's behind (49); weekly realistic homework (42). Objections: AI marking misleads students / aligned to exam / data safe / really free. Triggers: new term, drowning in grading, student failed, differentiator, "free + a class dashboard". Gathers: TEFL/ELT FB, Cambridge/IELTS teacher groups, r/TEFL, r/ESL, ELT on X/LinkedIn, teacher Discords, RO networks + Alex's school. Msg: "Assign real exam practice, auto-marked. Less grading, better results."

**Sharpen to verbatim:** community-extraction pass — `site:reddit.com/r/IELTS "band 6" "band 7"`, `"free FCE practice"`, FB "Cambridge FCE Romania"/teacher groups, app-review/YouTube mining for "I switched from X because".

## Strategic read (the pushback — check new ideas against this)
1. **Distribution before retention/WTP is backwards.** Phase 1 = learning sprint, not growth. KPI = signups + activation + real willingness-to-pay signals, not raw signups.
2. **Multi-market day-one = dilution.** 100 engaged RO users > 500 scattered strangers. If week 1 underperforms, pull back to RO hard.
3. **Decide the free/paid line now** (e.g. free daily quota, paid unlimited+mocks) so P1 messaging doesn't contradict P2. "Free unlimited" breaks unit economics (AI cost scales w/ active users).
4. **Market vs judges?** InfoEducatie rewards product+defense, not user count. Decide which the 20 days serve, or split deliberately. Most important call.
5. **You're the bottleneck, not tooling.** One channel done well + automation beats 15 channels. Tool-collecting = procrastination.
6. **Classroom is the best channel, not "a feature."** One teacher = 20-30 activated students + retention + testimonials + the P2 paid wedge (schools/tutors pay). Make it the **primary** sprint channel.
7. **Founder story = one-time window.** 18yo solo-builds a 20-exam AI tutor for the national IT olympiad. Spend it now on RO press + build-in-public short video.

**TL;DR:** anchor RO + teachers, sprint=learning, decide the paid line now, don't let the competition/toolkit distract from the two channels uniquely yours (teachers + founder story).

## Maturity: product ~3.5/5, go-to-market ~1/5
Strong: product depth/activation (4), brand visual (4), positioning (3), retention loops built-but-uninstrumented (3). Weak: analytics (1), attribution (0), owned email list (1), channels live (0), content/SEO (1), monetization (0), viral loop (1), experimentation (1).
**Fix order** (can't improve what you can't see): (1) measurement — PostHog+UTM [Item 0]; (2) acquisition — teacher+Reddit+video; (3) owned audience — newsletter opt-in; (4) positioning [~done]; (5) monetization — decide line now, build Aug; (6) SEO [P2]; (7) viral loop [P2]; (8) A/B [P2]. First three = the sprint.

## Phase 1 sprint (Jul 11–31)
**North Star = engaged email list** (jury proof now + P2 launch list). Targets (recalibrate wk1): ~300 signups (stretch 500, floor 150), 60%+ activation (≥1 exercise), 8-10 testimonials, 2-3 live teacher classrooms.

**Item 0 — survive traffic (days 1-2, before ANY promo):**
- [ ] Top up OpenRouter (~€30) — drained credits = "generation failed" for all.
- [ ] Confirm Azure Speech headroom (F0 now, S0 pay-go fallback).
- [ ] Verify per-user AI generation cap.
- [ ] Install analytics: PostHog (visit→signup→first exercise→return) + Vercel Web Analytics.
- [ ] Newsletter opt-in on landing.
- [ ] Buy real domain (~€12), point at Vercel.
- [ ] Run `/dev/perf` load sim @ ~100 VUs.

**Channels** (so multi-market doesn't split the hours): Anchor RO high-touch — tech/education press (founder story), Alex's school + 3-5 classroom teachers, RO Cambridge/BAC FB+Discord. Scale global medium-touch — helpful replies + one "I built a free X" in r/EnglishLearning/r/IELTS/r/languagelearning/exam subs; short vertical video EN (demos, founder story, tips). ES/FR low-touch — re-caption same videos, one post each in DELE/DELF communities. **Teacher outreach = highest leverage** — DM/email tutors "free tool + a class dashboard."

**Cadence (6-10 hrs/wk):** weekly batch-record 2-3 short videos (~1.5h), post per-market captions; daily ~25 min community help (not spam); ~Jul 20 press+teacher push; weekly 20-min PostHog review. **Measure:** PostHog funnel + UTM on every link; one weekly number = net new engaged signups.

**Parked decisions:** real domain vs vercel.app · PostHog vs GA4 · greenlight ~€55 Item-0 spend.

## Budget (authorize ~€55; all-in through summer <€120)
OpenRouter ~€30 (non-negotiable pre-traffic) · Azure €0-10 (F0 free, S0 fallback) · domain ~€12/yr · analytics €0 (PostHog + Vercel) · email tool €0 (Resend/Loops free) · buffer ~€15 · paid ads €0 (P2 only). Cost scales w/ unique generated content (cached + item bank), not user count.

## Phase 2 roadmap
**90-day (Aug-Oct) — turn on the business:** monetization (free/paid line + Stripe MCP; even free-quota + paid-unlimited/mocks) · retention instrumentation (PostHog cohorts on SRS/streak/push) · compounding SEO (exam-seo-page-generator, first 20-50 exam×skill×language pages) · viral loop (share-result card + class-invite) · teacher/B2B motion (repeatable "onboard a class", first schools) · optional paid test (only after organic proves the funnel) · schedule the agents. Exit: defined paid tier w/ first payers, visible retention, pages indexing.

**1-year (mid-2027):** organic engine (hundreds of catalog SEO pages + AEO/GEO cited by AI search) · loop (referral + classroom B2B2C as primary low-CAC; schools = B2B tier) · economics (tracked LTV/CAC/payback → switch on paid ads) · optional Google Play TWA (unlocks ASO) + ES/FR/LatAm expansion once RO+global-EN proven · outsource video volume, stay product+strategy. Success: self-sustaining loop, paid tier covering AI cost w/ margin, no longer dependent on a competition moment.

## Tooling

**Installed now (13, in `.claude/skills/`, keyless)** from `claude-marketing` repo: brand-dna, brand-voice-guidelines, icp-research, market-research, copywriting-frameworks, landing-page-optimizer, cro-auditor, social-media-strategy, content-creator, cold-email-outreach, email-composer, utm-attribution-strategy, pro-deck-builder. Invoke in plain English ("run cro-auditor on examcraft-ai.vercel.app").

**Install P2 (same repo):** pricing-strategy, programmatic-seo, seo-content-writer, technical-seo-audit, schema-markup-generator, aeo-geo-optimizer, llms-txt, ab-testing-framework, retention-churn-prevention, customer-journey-mapping, competitor-ads-analyst, research-digest, content-pipeline/workflow, remotion-video, google-analytics/tag-manager (if GA4), google/facebook/tiktok-ads (if budget), report/viz/diagram builders.

**Skip:** klaviyo/braze/shopify (ecommerce CRM), linkedin/microsoft-ads (wrong audience), paid-account audit tools, looker-studio, frontend-design (redundant), devops/repo skills, social-preview.

**MCPs = the real gap** (claude-marketing is knowledge, no live-data connectors). Install now (free): **PostHog MCP** (`mcp.posthog.com/mcp` — read funnels/KPI), **Reddit MCP** (GridfireAI, read-only, community extraction), **GSC MCP** (AminForou/mcp-gsc — indexability + P2 SEO seed). P2: DataForSEO (SERP, pay-per-call), Stripe (revenue), social-distribution (owned channels only), GA4/Google Ads (conditional). Skip: Ahrefs/Semrush (paid seats), HubSpot/Salesforce. ASO irrelevant (PWA) until a Google Play TWA wrap — then KenanAtmaca/aso-mcp.

**Content/social:** already solved — Higgsfield MCP (image+video+audio, hero demo), Canva MCP (graphics, jury deck), gpt-image-bridge. Gap is direction not tools. Organic scheduler: **Postiz** (open-source, MCP, 30+ platforms, draft-and-approve). **Reddit stays manual** — read-only MCP to find posts, reply by hand (biggest ban-avoidance rule). Paid ads P2 (TikTok/Meta/Google MCPs): read-only first, platform spend cap, never auto-spend.

**Custom skills to build** (nothing covers these): sprint-first — **community-growth-sop** (Reddit/Discord/FB growth without bans), **shortform-video-hook** (education TikTok/Reels scripts, per-market captions), **launch-asset-kit** (one angle → landing hero + 3 social/market + Reddit post + email + press blurb), **testimonial-harvester** (feedback → social proof). P2 — **exam-seo-page-generator** (catalog programmatic SEO, biggest latent surface), **viral-loop-designer** (share-band-score/invite/class-invite), **exam-prep-growth** (activation/SRS-habit/deadline-urgency playbook), **language-market-localizer** (native localization not translation). Scaffold via `skill-creator`.

**Custom agents** (skill+MCP on a schedule): **growth-monitor** (daily — PostHog+GSC digest, names today's one lever), **community-listener** (daily — scan subreddits for "actively seeking" posts, draft replies to approve), **content-repurposer** (weekly — hero asset → per-platform/market variants), **sprint-standup** (daily 5-line digest).

## Architecture
```
DATA (Supabase · PostHog · Search Console · Reddit)
  → via MCPs → KNOWLEDGE (13 installed + custom skills)
  → AGENTS (growth-monitor · community-listener · content-repurposer · sprint-standup)
  → HUMAN (approve drafts, record, reply, decide, spend)
  → SURFACES (landing+newsletter · short-form video · Reddit · teacher outreach)
  → results back into DATA → loop
```
Loop: data in → skills frame → agents draft → you approve → surfaces publish → results back. P1 semi-manual (invoke + approve everything); P2 adds scheduling. Nothing auto-posts to communities. **Guardrail:** the system is leverage only if it saves hours — if maintaining costs more than it saves, cut it back.
**Build sequence:** Item 0 (data layer + 3 MCPs) → build 5 sprint-first skills/agents → run semi-manual through sprint → P2 adds scheduling + SEO/monetization.
