# Nexus / examcraft — Marketing & Profitability

Single source of truth (consolidated 2026-07-13 from the 11-file `marketing/` folder, the profitability plan, and the former project-local marketing skill suite). **#1 goal: make the app profitable.** Goals are directional TARGETS, not promises (honest-numbers brand rule). Prices are launch HYPOTHESES until real cost is measured.

## Product & status
AI exam-prep + language-acquisition platform. Exams: Cambridge KET/PET/FCE/CAE/CPE, IELTS Academic/GT, TOEFL iBT, DELE, DELF/DALF, Goethe. Skills: Reading/Writing/Listening/Speaking/Use of English. Also: Teaching Mode (leveled news feed, Personal Language Graph, SRS, live AI conversation), mocks, diagnostics, mistake hub, drilling, study plans, multi-tenant teacher/classroom, installable PWA. UI EN/RO/ES/FR; teaches EN/ES/FR/DE. Stack: Next.js 15 / React 19 / Supabase / OpenRouter (Haiku, + item bank driving gen cost toward ~$0) / Azure Speech (F0 free tier, S0 paid fallback) / Vercel. Prod: examcraft-ai.vercel.app. **Free, pre-revenue.** Solo founder (Alex, 18, RO), ~6-10 hrs/wk. Founder story = one-time press window, expires when InfoEducatie ends.

## Positioning
**One-liner:** "Free, unlimited, exam-accurate AI practice for Cambridge, IELTS, TOEFL, DELE, DELF, Goethe: instant AI marking, real-voice speaking, explained in your own language."
**Differentiators:** free+unlimited (vs paid official/tutors) · exam-accurate formats+mark schemes (vs Duolingo) · AI-graded speaking AND writing · native-language explanations · multi-exam/language.
**Voice:** The Mentor: warm-editorial, precise, calm, no-hype. Avoid superlatives, casino gamification, fake urgency, AI-slop, score over-promises.
**Values:** honest numbers · calm not casino · exam-accurate · accessible.
**Proof, don't claim** (every asset): AI marking a real writing task w/ band feedback · speaking w/ real voice + pronunciation score · instant unlimited papers · native-language explanations. One 60-90s clip reused everywhere. Trust is the shared objection across all personas.
**Brand:** Fraunces (display) + system sans. Paper `#fdfcf8`, moss `#5D7052`, clay `#C18C5D`, navy `#183F73`. Warm/editorial + botanical + kangaroo mascot + organic blobs. CSS/IntersectionObserver motion, transform/opacity only, reduced-motion honored. Tagline "Watch it teach you" (verify live before public assets).

## Personas (Pain = Frequency×Intensity, /100)
**1. Exam-year student** (primary volume; RO anchor + global). 16-19, Cambridge FCE/CAE / school cert, phone-first, no money (parent pays), night bursts, juggling BAC. Pains: no cheap speaking/writing feedback (81); papers paywalled (64); wrong answers unexplained (56); generic apps ≠ real exam (42). Objections: is AI marking accurate · real format · really free · who built it. Triggers: exam registered, bad mock, tutor pricey, teacher/friend rec, "free"+"unlimited". Gathers: r/EnglishLearning, r/cambridge_exams, r/languagelearning; TikTok #fce #cambridgeexam #ielts; RO FB (Cambridge/examene engleza/BAC); study Discords; exam-YouTube comments. Msg: "Practice the real FCE/CAE speaking, free, instant feedback."
**2. Adult IELTS/TOEFL candidate** (highest intent, most likely to pay). 22-35, band for immigration/uni/job. India/Nigeria/Philippines/MENA/LatAm/EU. Time-poor, high-stakes, retake ~$200+. Pains: expensive/slow writing+speaking feedback (81); "am I at band by my deadline?" (72); unknown weak sub-skill (56); official material runs out (42). Objections: predicts real band · speaking score credible · aligned to current test. Triggers: test booked, missed band, visa/uni deadline, retake cost. Gathers: r/IELTS, r/TOEFL, r/ImmigrationCanada, r/AusVisa, IELTS FB, band-9 YouTube, Quora. Msg: "Free unlimited IELTS writing+speaking, AI-scored to a band." / "Know your weak sub-skill before test day."
**3. Teacher/tutor** (buyer + multiplier, B2B2C, the budget holder). Preps Cambridge/IELTS, measured by results, grades unpaid evenings. RO/ES/global TEFL. Pains: grading writing/speaking = unpaid time (72); can't give enough speaking practice (64); can't see who's behind (49); realistic weekly homework (42). Objections: AI marking misleads students · aligned to exam · data safe · really free. Triggers: new term, drowning in grading, student failed, differentiator, "free + class dashboard". Gathers: TEFL/ELT FB, Cambridge/IELTS teacher groups, r/TEFL, r/ESL, ELT on X/LinkedIn, teacher Discords, RO networks + Alex's school. Msg: "Assign real exam practice, auto-marked. Less grading, better results."
**Sharpen to verbatim** (community-extraction): `site:reddit.com/r/IELTS "band 6" "band 7"`, `"free FCE practice"`, FB "Cambridge FCE Romania"/teacher groups, app-review/YouTube "I switched from X because".

## Strategic read (the pushback: check new ideas against this)
1. **Distribution before retention/WTP is backwards.** Phase 1 = learning sprint, not growth. KPI = activation + real WTP signals, not raw signups.
2. **Multi-market day-one = dilution.** 100 engaged RO users > 500 scattered strangers. Underperform wk1 → pull back to RO hard.
3. **Decide the free/paid line now** so P1 messaging doesn't contradict P2. "Free unlimited" breaks unit economics (AI cost scales w/ active users).
4. **Market vs judges?** InfoEducatie rewards product+defense, not user count. It is a jury, not a market ($0 revenue). Decide what the sprint serves.
5. **You're the bottleneck, not tooling.** One channel done well + automation beats 15 channels. Tool-collecting = procrastination.
6. **Classroom is the best channel, not a feature.** One teacher = 20-30 activated students + retention + testimonials + the P2 paid wedge. Make it the **primary** channel.
7. **Founder story = one-time window.** 18yo solo-builds a 26-exam AI tutor for the national IT olympiad. Spend it now on RO press + build-in-public short video.
**TL;DR:** anchor RO + teachers, sprint=learning, decide the paid line now, don't let competitors/toolkit distract from the two channels uniquely yours (teachers + founder story).

## Strategy options — pick the bet
Five paths to profit; they differ in *who pays and how*, not in the free-core / meter-the-voice-and-mocks principle.

| # | Bet | Who pays / how | Price shape | Channel | Cash | Risk | Best if |
|---|---|---|---|---|---|---|---|
| A | **Teacher-first B2B2C**, students free | teachers/schools, recurring | ~$19-35/seat/mo, ≤30 students | teacher outreach + edu press | slow | sales cycle + pooled-quota must be built right | warm teacher intros; want durable recurring B2B |
| B | **Prosumer freemium**, sell the high-intent adult | individuals, recurring | ~$8/mo Pro, meters voice+mocks | SEO + search intent + Reddit | medium | ~3-4mo tenure to exam = churn; CAC vs low price tight | self-serve machine + cheap intent traffic |
| C | **Short-duration passes**, weekly billing | individuals, pay-per-week | ~$3.99/wk, exam-date-triggered | in-app countdown + search | **fast** | lower per-user revenue; needs per-week cost cap | lowest-commitment crammer entry |
| D | **Free + affiliate/attention**, never charge users | affiliates/tutors/sponsors/license | booking affiliate, tutor lead-gen, powered-by license | mass organic reach | slow+uncertain | needs huge traffic; weakest, ad-heavy clashes w/ calm-not-casino | traffic explodes, no billing yet |
| **A+B** | **Hybrid (recommended)**: teacher seats primary, individual Pro secondary | both | $19 seat + $8 Pro | teacher outreach + organic + press | medium | two motions solo, sequence don't split | most durable engine (A) + near-term volume (B) |

**Recommendation: A+B.** Teacher/classroom = highest-LTV, most-defensible, budget-holding buyer (primary); individual Pro monetizes the free-tier + press volume while the teacher cycle plays out. C (weekly) folds in as the crammer entry (Pro billed by week). D is a fallback if traffic dwarfs conversion.

## Free/paid line — gate by ROI, not by cost (the core decision)
A 10-agent ROI poll ([gate-roi-report.md](active/consensus/gate-roi-report.md)) ranked gates by *(WTP × conversion) − growth cost + AI cost saved*. Winner is NOT the expensive ops (speaking, mocks): it is **what the anxious paying candidate values: "am I ready?" and "is my writing good enough?"**. Two jobs: **cost-caps protect margin** (on the expensive ops), **value-gates drive revenue** (readiness + writing + mocks).

**Free forever (growth core, never gated):** reading, Use of English, listening, **basic per-attempt score**, study plans, Teaching-Mode reader + **word-saving** (save + first-tap cached gloss) + Personal Language Graph + SRS, **seeing your mistakes + the correct answer** (hiding a right answer is a dark pattern), + **generous AI explanations** in-language (anti-abuse cap only: ranked DEAD LAST to gate, they are daily-habit glue).
**Pro is sold on, in ROI order:** ① **band-readiness / deep diagnostics + PDF** (highest ROI: ~zero cost, highest WTP; but keep the basic per-attempt score free, gate the DEEP analysis, never the user's own progress). ② **unlimited detailed writing feedback** (co-top: #1 named pain, low friction). ③ **full mocks** (naturally low-frequency). ④ **unlimited speaking**, softened (MEDIUM demand confirmed: mic friction suppresses breadth; free = 1-2 taste, not the headline). ⑤ **unlimited AI mistake-drilling + pattern analysis** (also the retention engine → a taste, not a wall). ⑥ **priority generation** (bundled perk).
**Cost caps (separate job, bound COGS not sell Pro):** ~3 voice/wk, 1 mock/mo, high explanation cap, second-tap-gloss anti-abuse cap. **Hard rule: scope any gloss cap to the second-tap `translateWordEntry` ONLY, never the save path** (a save needs a gloss first; a broad tap cap silently blocks saving). **Guardrail (meter creep):** caps set ONCE from measured cost, not a lever to tighten under pressure.

## Plans, prices & perks (pricing)
All paid ops draw on one **points budget** (bounds COGS): 1 speaking = 1pt · 1 full mock = 6pts · 1 detailed writing grade = 1pt · reading/UoE/listening/explanations/word-saving/SRS = **0pts (free)**.

| Plan | Global | Romania (PPP) | For | Ships |
|---|---|---|---|---|
| **Free** | **$0 forever** | $0 | everyone, the growth engine | live |
| **Pro weekly** | **$3.99/wk** (cancel anytime) | ~15 RON/wk | crammers, pay only weeks-to-exam | Aug 1 (v1) |
| **Pro monthly** | **$7.99/mo** | 29 RON/mo | paying adults + continuous learners | Aug 1 (v1) |
| **Pro annual** | **$59/yr** (~38% off) | 249 RON/yr | committed, prepaying (better cash+CAC) | Phase 2b |
| **Classroom** (teacher seat) | **$19/mo** or $149/yr, ≤30 students | 79 RON/mo | teachers/tutors/centers, the budget holder | Aug 1 (v1) |
| **School** | **$249/yr**, ≤10 teachers + 500 students | — | academies w/ procurement | Phase 2b |

**Free tastes** (so nobody hits a wall in the press window): 3 speaking/wk · 2 AI essays/wk · 1 mock/mo · 1 drill/pattern taste · 15 deep-gloss/day. Only the **deep band-readiness report** is locked (basic score stays visible).
**Pro** = everything free + band-readiness report & deep diagnostics + PDF + trends · unlimited detailed writing feedback · unlimited mocks + reports · unlimited speaking (softened) · unlimited mistake-drilling + weekly patterns · priority gen. *Fair-use 60pt/mo* (≈60 speaking or 10 mocks or a mix; RO tighter ~40pt to hold the same dollar-cost ceiling since COGS is USD).
**Pro weekly** = same perks, billed weekly cancel-anytime. **Duration ladder (longer = cheaper/wk):** weekly $3.99 → monthly ~$1.84/wk → annual ~$1.13/wk. Fair-use ~15pt/wk. Surfaced in the exam-countdown UI ("exam in 12 days? ~2 weeks of Pro for ~$8, no monthly plan"). Replaces the mispriced one-time Sprint Pass.
**Classroom** = all Pro class-wide + gradebook + homework auto-grading; **students never see a paywall.** Pooled ~540 speaking-pt + 30 mocks/mo (above the free per-student rate: a paying student must never get worse access than a free one). *Caveat: reprice $25-35 or add metered overage once cost is measured (see harsh model: below its own worst-case COGS at full use).* Primary because one 15-min call activates 20-30 students at near-zero CAC, buyer has budget, retention is school-year-long, already built (migrations 0030/0031, RLS-verified).
**Launch order:** Aug 1 (v1): Free + Pro (weekly+monthly, one Stripe product two intervals, global USD) + Classroom (hardcoded per-seat SUM cap), gate paid ops off the cost-weighted quota, gate the deep readiness report. Phase 2b (after first clean payments): Pro annual, RO PPP, School, the real pooled-quota engine.

### Pricing rule (prices are hypotheses until cost measured)
- **Formula:** each price ≥ **3× measured monthly AI COGS** at expected usage (~70% margin). Worked: voice ≈ $0.10, mock ≈ $0.55 at S0 → a 60pt month (~30 voice + 5 mocks) ≈ $5.75 COGS → ~$17 floor, so **$7.99 only survives if measured cost is 2-3× lower or the budget is smaller.** Size the budget to the price you can charge.
- **Repricing trigger (before Aug 1, non-negotiable):** any SKU under 50% gross margin → price OR point budget changes before launch. No launch at a loss.
- **Blocking task:** instrument real per-op cost (voice = 2 AI passes: STT + grade; mock = multi-skill) under Azure **S0** before finalizing numbers.

## Unit economics (contribution margin = revenue − AI COGS; LTV > CAC)
1. **Instrument REAL per-op cost first.** The $0.05-0.15/voice, $0.30-0.60/mock figures are estimates on F0; F0 exhausts at volume → S0 paid. Blocks Aug-1 pricing, does not follow it.
2. **One cost-weighted quota, not multiple "unlimited" promises.** 60pt/mo ≈ 10 mocks or 60 voice; throttle to queued gen past the cap, no hard wall. "Unlimited mocks + unlimited speaking" under one $8 = guaranteed loss.
3. **Route ALL voice-AI through one shared `voice_turns` bucket** (exam speaking + mock speaking legs + Teaching-Mode "Talk about this", which runs the identical pipeline as `history.mode='teaching'`, `part='speaking_part1'`). Today it is a free uncapped backdoor to the priciest op.
4. **Org-wide daily AI-spend circuit-breaker**, independent of per-user quota (every free submission fires verify + explain; warm-prefetch speculatively generates). The existing `consume_ai_quota` RPC (8/min + 50/day flat) is a start, is NOT cost-weighted, does NOT separate cheap reading from expensive voice; extend it.
5. **PPP caps by dollar-cost, not session-count.** A RO user at €5.8 costs the same USD as a US user at $8; tighten RO fair-use to the same dollar ceiling or fund the thinner margin as acquisition cost.

## Profitability by user count (harsh model)
**All costs MODELED, not measured** (real Azure S0 rates + token counts = the still-unrun blocking task). Directionally right, not precise; the conclusion survives a wide error band because the failure is structural.

**The governing inequality (memorize this):** at any real scale fixed cost vanishes per user, so profit reduces to
> **free_COGS_per_active_free_user ≤ conversion_rate × payer_monthly_contribution**

With realistic freemium (conversion 1.5-3%, payer contribution ~$2-4/mo after Stripe + AI), the right side is **$0.03-$0.12 per free active user per month.** That is the entire budget each free active user is allowed to cost.

**Cost inputs (per op):** generation ≈ $0 served from the item bank (a DB read), ~$0.003-0.012 only on a cold cell → **gen is NOT the problem.** AI explanation/submission ~$0.010 (uncacheable, per-user, HIGH frequency = the quiet #1 leak). Fresh listening TTS ~$0.02-0.05 first time (cached after; free on F0 until the 0.5M-char/mo quota, then S0). Speaking session ~$0.05-0.10 all-in (TTS+STT+2 grades, the priciest, uncacheable). Writing grade ~$0.018. Full mock ~$0.10-0.30. Stripe 2.9%+$0.30/charge: 6.6% on $7.99, **10.5% on $3.99 weekly**.

**Free-user COGS/MAU:** as specced (3 speaking + 2 essays + 1 mock + generous explanations free) → engaged ~$2.00, casual ~$0.20, blended **~$0.92/MAU** (the free speaking taste alone ~$0.84). Disciplined (no free speaking taste, tight explanation cap, bank covers gen, listening cache-hit) → **~$0.10-0.20/MAU.**

**Payer contribution** = $7.99 − $0.53 Stripe − AI COGS: light/avg Pro (~30-40% of cap) ~$3 COGS → **+$4.00/mo**; heavy Pro (full 60pt, ~$5.75 COGS at S0) → **+$1.71 or NEGATIVE.** On a deadline product, power users cluster → average contribution sinks toward $2. This is why the ≥3× rule flags $7.99 as under-priced for the cap as sized.

**Net/month by registered users** (MAU = 30% of registered; payer contribution +$4/mo light-avg; fixed = Vercel $20 + Supabase $25, scaling to ~$200 at 100K):

| Registered | MAU | Regime A **as specced** (free $0.92/MAU, 1.5% conv) | Regime B **disciplined + best case** (free $0.10/MAU, 3% conv, + classrooms) |
|---|---|---|---|
| **1,000** | 300 | ~5 payers +$18; free −$271; fixed −$45 → **−$298** | ~9 payers +$36; free −$29; fixed −$45 → **−$38** |
| **10,000** | 3,000 | ~45 +$180; free −$2,719; −$45 → **−$2,584** | ~90 +$360; free −$291; +5 classes +$25; −$45 → **~+$49** |
| **100,000** | 30,000 | ~450 +$1,800; free −$27,200; −$200 → **−$25,600** | ~900 +$3,600; free −$2,910; +60 classes +$360; −$200 → **~+$850** |

**Read this as:** as specced the plan **loses money at every scale and the loss GROWS with users** (the free tier is a linear burn that dwarfs thin payer revenue). Only the disciplined + optimistic bookend reaches profit, and even at 100K nets **~$850/mo** (a part-time wage). Anything between the regimes is a loss.

**Three things that must ALL be true to not lose money:** (1) **free COGS ≤ ~$0.10/MAU** (no free speaking taste or 1-lifetime not 3/wk, real explanation cap, bank carries ~all gen; the current ~$0.92 needs a fantasy ~23% conversion). (2) **conversion ≥ 3% of MAU** (freemium edu typically 1-3%; 1.5% is the honest planning number and stays negative until ~50K). (3) **payers stay light OR the price rises** (the 60pt cap + ≥3× rule are load-bearing).

**Classroom is priced below its own worst-case cost:** $19 vs ~540×$0.07 + 30×$0.20 + 30 students' free surface ≈ **~$60 COGS = −$41/mo/class at full use**; near break-even only at 20-30% utilization, which contradicts wanting engaged classes. **Reprice $25-35 or add metered overage before Aug 1.**

**Phase 1 is pure burn, zero revenue.** At the target ~2,500 signups (~750 MAU): as specced **~$690/mo burn** (budget gone in ~3 days), disciplined ~$75-150/mo. F0 absorbs listening TTS (~180 fresh exercises/mo) until it exhausts, then S0 steps up. A viral spike is a cost event unless the circuit-breaker ships first.

**The Aug-1 conversion trap:** users who joined "free forever" largely will NOT convert when a paywall appears (anchoring + "you changed the deal"). The Phase-1 base is mostly a **COGS liability, not a conversion pipeline**; real monetization starts Aug 1 from ~zero, on users who never knew the ungated version.

**Realism verdict (harsh):** InfoEducatie is a jury not a market; RO WTP is low (29 RON vs free past-papers/YouTube); global IELTS/TOEFL is crowded, budget-heavy, SEO-moated (E2, Magoosh, Duolingo, British Council) and a solo 18yo cannot buy exam-keyword ads ($2-10 CPC) or out-SEO incumbents fast. Structural churn (pass exam → leave) caps paying tenure at ~2-4mo → LTV ~$8-30 gross, almost no room to pay for growth; only organic + referral + warm teacher outreach clear LTV>CAC, all slow and low-volume for one person. **Most likely 12-month outcome: MRR ~$100-500 with COGS near or above it = a subsidized portfolio project.** Best realistic 1-3yr ceiling if everything goes right (disciplined free tier + 3% conversion + working teacher motion + organic to 50-100K users): **ramen-profitable ~$500-1,500/mo net** (the ceiling, not the expected case). **Bottom line: a strong product and a genuine credential/portfolio asset, but as a profit engine a break-even-at-best proposition on these numbers. The lever is NOT pricing, it is free-tier cost discipline: ship the cost-weighted quota and kill the free speaking taste before anything else, or scale makes losses worse.**

## Phase 1 — product FREE (now → Jul 31)
North Star = **an engaged email list** (jury proof now + P2 launch list). Targets (recalibrate wk1): ~300 signups (stretch 500, floor 150), 60%+ activation (≥1 exercise), 8-10 testimonials, 2-3 live teacher classrooms.

**Item 0 — survive traffic (days 1-2, before ANY promo):** top up OpenRouter (~€30, drained credits = "generation failed" for all) · confirm Azure headroom (F0 now, S0 fallback) · verify per-user AI gen cap · install PostHog (visit→signup→first exercise→return) + Vercel Web Analytics · newsletter opt-in on landing · buy real domain (~€12) → Vercel · run `/dev/perf` load sim @ ~100 VUs.

**Engineering (downside protection + revenue prep, mostly code not marketing hours):**
- [ ] **Cost-weighted voice+mock quota + shared `voice_turns` bucket + daily org circuit-breaker.** The only thing between the InfoEducatie spike and an uncapped bill against zero revenue. *Goal: no op runs uncapped; free-tier worst-case bounded ~$2-3/user/mo (target ~$0.10/MAU per the harsh model).*
- [ ] **Instrument real per-op AI cost** (voice, mock, per-free-MAU verify+explain+warm). *Goal: a measured cost table that sets every price/cap before Aug 1.*
- [ ] **Smallest paywall behind a flag (OFF until Aug 1):** ONE Stripe price (Pro monthly), gating voice+mocks off the quota; teacher-seat cap as a hardcoded per-seat SUM. *Goal: Aug 1 flips live with zero rebuild; first test payment clears cleanly.*

**Marketing (the 6-10 hrs/wk):**
- [ ] **Onboard 3-5 WARM teachers** (people Alex knows / one intro away, NOT 15-20 cold) via one recorded 10-min setup walkthrough reused for all; live time for the 1-2 best. *Goal: 3-5 activated classrooms (~60-150 students) as the warm Aug-1 conversion cohort.*
- [ ] **One authentic founder-story video** (phone quality fine, authenticity > polish) on the AI speaking-grading demo, cross-posted TikTok/Reels/Shorts, **+ a Product Hunt launch** timed to the InfoEducatie submission. Drop cold journalist outreach. *Goal: 1 breakout video, PH live, 1,500-3,000 signups from the window.*
- [ ] **Go deep in 1-2 communities where Alex has real standing** (RO bacalaureat/olimpiada spaces; InfoEducatie is a provable credential), value-first, no link-drops. *Goal: 500-800 signups, zero bans.*
- [ ] **Instrument funnel + retention (PostHog D1/D7/D30 by channel) + email capture** ("want early access to Pro/Teacher pricing?") on the free surface. *Goal: 300+ emails + a real retention baseline so Aug-1 pricing isn't a guess.*

**Phase 1 paid channels: $0.** The ~€55 budget is preserved for Phase 2, where a monetized funnel finally exists to test CAC against. **DEFERRED (logged, not silently attempted):** 6-8 community sweep, referral programs, case studies, paid ads, SEO cadence, cold teacher outreach, journalist pitching, School license. Profitability comes from getting *one teacher to pay and learning from it*, not doing ten things adequately.

## Phase 2 — monetize (Aug 1+)
**Flip the paywall live.** Then in order: **convert the 3-5 pilot teachers to paid seats first** (warm converts far cheaper than cold, grandfathered discount). *Goal: 3-5 paying classrooms in month 1.* · **3-touch launch email** to the waitlist. *Goal: convert captured emails at a measured rate.* · **add deferred SKUs after the first clean payments:** Pro annual, real pooled-quota engine, RON/PPP, School (weekly ships at v1). · **Paid channels: retargeting ONLY, hard-capped, CAC-gated** (Meta/Google retarget warm free users who tried voice/writing, ~$5-10/day, cap ~$150; prove ≥3-5% retarget-to-purchase before any cold channel; then long-tail search "IELTS speaking practice online", "DELE B2 mock", ~$10-20/day cap ~$150-200; reinvest 20-30% of MRR once >~$200/mo). **Never scale past a CAC ceiling of 3 months of CONTRIBUTION margin** (thin margin may make that ~$9-15 not $24, deciding whether any paid channel clears the bar). Never pay to acquire students; never cold-ad teachers. · **Referral + 2-3 case studies:** defer 60-90 days; a personal "want to tell your class?" ask substitutes. · **SEO: low-effort background** (2-4 bottom-funnel posts/mo across EN/RO/ES/FR/DE + schema/sitemap hygiene), compounding, ranked last.
**Exit criteria:** a defined paid tier w/ first paying teachers + individuals, contribution-margin-positive per user, retention you can see, pages indexing.
**1-year (mid-2027):** organic engine (hundreds of catalog SEO pages + AEO/GEO cited by AI search) · loop (referral + classroom B2B2C primary low-CAC; schools = B2B tier) · tracked LTV/CAC/payback → switch on paid ads · optional Google Play TWA (unlocks ASO) + ES/FR/LatAm expansion once RO+global-EN proven · outsource video volume, stay product+strategy. Success: self-sustaining loop, paid tier covering AI cost w/ margin, no longer dependent on a competition moment.

## Ranked roadmap
1. **Cost-weighted quota + shared voice bucket + circuit-breaker** (P1): zero-revenue-cost downside protection, blocks nothing.
2. **Instrument real AI cost** (P1): cheap, blocks pricing.
3. **Onboard 3-5 warm teachers** (P1): seeds the primary engine with a warm cohort.
4. **Founder-story video + Product Hunt** (P1): the one-time non-repeatable press window.
5. **Smallest paywall behind a flag** (P1 → flip Aug 1): the single blocking dependency for all revenue.
6. **Convert pilot teachers to paid** (P2): cheapest first revenue.
7. **Weekly Pro in the exam-countdown UI** (v1): highest-intent crammer pays only weeks-to-exam.
8. **Referral + case studies** (P2): near-zero-CAC on a warm base.
9. **Retargeting-only paid, CAC-gated** (P2): the only paid tactic with a plausible LTV>CAC path.
10. **Low-effort SEO cadence** (P2, ongoing): compounding background.

## Must-verify before pricing (red-team blocking list)
Real per-op cost under S0 (voice = 2 passes; mock = multi-skill) · every "unlimited"/"soft cap" replaced by a published hard ceiling (Pro 60pt/mo, Weekly ~15pt/wk, Classroom pooled ~540pt) · teacher allotment sized ABOVE the free per-student rate (else paying < free), reprice if cost demands (likely $25-35 or $19 + overage) · LTV recomputed as Σ(revenue − COGS) over tenure, CAC ceiling reset against contribution margin · per-free-MAU cost quantified, org daily circuit-breaker live · explanation cap + drill cost sized from measurement (a COGS lever, not only conversion).

## Budget (authorize ~€55; all-in through summer <€120)
OpenRouter ~€30 (non-negotiable pre-traffic) · Azure €0-10 (F0 free, S0 fallback) · domain ~€12/yr · analytics €0 (PostHog + Vercel) · email €0 (Resend/Loops free) · buffer ~€15 · paid ads €0 (P2 only). Cost scales w/ unique generated content (cached + item bank), not raw user count; but per-submission explanations + voice DO scale w/ active users (see harsh model).

## Maturity (product ~3.5/5, go-to-market ~1/5) + fix order
Strong: product depth/activation (4), brand visual (4), positioning (3), retention loops built-but-uninstrumented (3). Weak: analytics (1), attribution (0), owned email (1), channels live (0), content/SEO (1), monetization (0), viral loop (1), experimentation (1).
**Fix order** (can't improve what you can't see): (1) measurement (PostHog+UTM, Item 0) → (2) acquisition (teacher+Reddit+video) → (3) owned audience (newsletter) → (4) positioning [~done] → (5) monetization (decide line now, build Aug) → (6) SEO [P2] → (7) viral loop [P2] → (8) A/B [P2]. First three = the sprint.

## Higgsfield content brief
Keep the complete strategy in this file, but do **not** paste all of it into every generation call. For each asset, give Higgsfield only the relevant brief below plus the channel, duration, aspect ratio, and desired action. This preserves consistency without diluting a visual prompt with pricing and unit-economics detail.

**Objective:** earn trust and demonstrate the product, then drive one clear action: try a real exam task, join the email list, or ask for a classroom pilot. Content is evidence, not generic motivation.

**Primary story:** Alex, an 18-year-old Romanian solo founder, built an exam-accurate AI tutor for InfoEducație because students cannot get affordable, immediate feedback on speaking and writing. Use the competition as credibility, never as the whole value proposition.

**Audience order:** (1) Cambridge exam-year students in Romania, (2) teachers who can activate a whole class, (3) high-intent global IELTS/TOEFL candidates. Make one asset for one audience. Do not combine all three into vague “learn languages faster” messaging.

**Proof moments to show:** a real writing task receiving band feedback; a speaking answer receiving pronunciation and exam feedback; a realistic paper appearing instantly; a wrong answer explained in the learner's own language; a teacher assigning work and seeing class progress. Show the interface and outcome instead of claiming that the AI is accurate.

**Visual direction:** warm editorial paper, botanical details, restrained organic shapes, Fraunces display type, system sans body type, paper `#fdfcf8`, moss `#5D7052`, clay `#C18C5D`, navy `#183F73`. The kangaroo mascot may appear as a subtle guide. Motion should feel calm and precise, with purposeful camera movement and tactile paper-like transitions. Avoid neon gradients, glossy 3D AI imagery, floating dashboards, excessive particles, casino energy, and generic “student wearing headphones” stock scenes.

**Voice and copy:** warm, precise, calm, specific, and slightly editorial. Short sentences. Use real exam names and concrete product actions. Avoid superlatives, hype, fake urgency, guaranteed-score language, and fabricated metrics. “Watch it teach you” may be used only after verifying it is still the live tagline.

**Repeatable content pillars:**
1. **Proof demo:** one difficult speaking or writing task, answer, feedback, and improvement.
2. **Founder build story:** a real problem, a build decision, and what changed for learners.
3. **Exam insight:** one common mistake and how Nexus explains or drills it.
4. **Teacher leverage:** homework assigned once, auto-marked, with useful class visibility.
5. **Product craft:** a behind-the-scenes interaction, animation, voice, or feedback detail that makes practice feel credible.

**Hero video template (60-90s master, then cut down):** 0-2s show the painful exam moment; 2-8s state the specific problem; 8-35s demonstrate one complete task-to-feedback loop; 35-50s show why it is different from generic language apps; 50-65s add the founder/InfoEducație proof; final seconds use one CTA. Recut into 9:16 TikTok/Reels/Shorts, a muted landing-page loop, teacher outreach clip, Product Hunt media, and jury-deck footage.

**Generation workflow:** read this brief first; choose one audience, proof moment, and CTA; draft a shot list and on-screen copy; generate only the missing footage or audio through Higgsfield MCP; combine it with real screen recordings; review for product accuracy, readable text, brand fit, and no invented UI; require human approval before publishing. Real UI footage should carry the factual claims. Generated footage supplies atmosphere, transitions, and supporting scenes, not fake product evidence.

## Tooling
The former 13-skill project-local marketing suite was removed after its Nexus-specific conclusions were consolidated here. Use this file as the durable context and bring in a specialized skill only for the active deliverable instead of maintaining overlapping generic playbooks.
**Consider in P2 only when needed:** pricing strategy, programmatic SEO, technical SEO/schema, AEO/GEO, A/B testing, retention, customer journey mapping, Remotion video, and ad-platform guidance after budget exists. **Skip:** Klaviyo/Braze/Shopify, LinkedIn/Microsoft Ads, Looker Studio, duplicate frontend/devops skills, and social-preview tooling.
**MCPs provide live connectors; this file provides the strategy.** Now (free): **PostHog MCP** (`mcp.posthog.com/mcp`, read funnels/KPI), **Reddit MCP** (GridfireAI, read-only extraction), **GSC MCP** (AminForou/mcp-gsc, indexability + P2 SEO). P2: DataForSEO (SERP pay-per-call), Stripe (revenue), social-distribution (owned only), GA4/Google Ads (conditional). Skip: Ahrefs/Semrush, HubSpot/Salesforce. ASO irrelevant (PWA) until a Google Play TWA.
**Content/social already solved:** Higgsfield MCP (image+video+audio, hero demo), Canva MCP (graphics, jury deck), gpt-image-bridge. Scheduler: **Postiz** (open-source MCP, 30+ platforms, draft-and-approve). **Reddit stays manual** (read-only MCP to find, reply by hand: the biggest ban-avoidance rule). Paid ads P2 read-only first, spend cap, never auto-spend.
**Custom skills to build:** sprint-first — **community-growth-sop** (ban-free Reddit/Discord/FB), **shortform-video-hook** (per-market edu scripts), **launch-asset-kit** (one angle → hero + 3 social + Reddit + email + press), **testimonial-harvester**. P2 — **exam-seo-page-generator** (programmatic SEO, biggest latent surface), **viral-loop-designer**, **exam-prep-growth**, **language-market-localizer**. Scaffold via `skill-creator`.
**Custom agents (skill+MCP on a schedule):** **growth-monitor** (daily PostHog+GSC digest, today's one lever), **community-listener** (daily scan subreddits for "actively seeking", draft replies to approve), **content-repurposer** (weekly hero → per-platform/market variants), **sprint-standup** (daily 5-line digest).

## Architecture
```
DATA (Supabase · PostHog · Search Console · Reddit)
  → MCPs → KNOWLEDGE (13 installed + custom skills)
  → AGENTS (growth-monitor · community-listener · content-repurposer · sprint-standup)
  → HUMAN (approve drafts, record, reply, decide, spend)
  → SURFACES (landing+newsletter · short-form video · Reddit · teacher outreach)
  → results back into DATA → loop
```
P1 semi-manual (invoke + approve everything, nothing auto-posts to communities); P2 adds scheduling. **Guardrail:** the system is leverage only if it saves hours; if maintaining costs more than it saves, cut it back. **Build sequence:** Item 0 (data layer + 3 MCPs) → 5 sprint-first skills/agents → semi-manual through the sprint → P2 adds scheduling + SEO/monetization.

## Content engine — organic video loop (2026-07-14)
Second marketing loop, distinct from `marketing-plan` (which self-improves THIS doc). `content-engine` PRODUCES organic content and self-improves on what performs. Lives at `loops/content-engine/` (STATE, HUMAN-GATES, TRIGGER, verify.mjs) + skills `content-engine` (driver) and `content-engine-knowledge` (brand, personas, 6-dim rubric, Higgsfield tool+cost guide, `/prompt`-hardened worker+judge prompts). Built with `/loop-maker` + `/prompt`.

**How it works** (evaluator-optimizer + Sonnet fan-out, per the never-fan-out-on-Opus/Fable rule): each run fans out ~10 Sonnet angle-workers (persona × hook × format), a single Sonnet judge scores them on a 6-dimension rubric (hook · brand-voice · persona-fit · proof-led · platform-fit, each 0-20, + an honesty gate that caps a fabricated-metric/score-promise angle at 60; bar 82), the top-K winners generate via the Higgsfield MCP, get assembled into full TikTok/Reels/Shorts kits, and a deterministic `verify.mjs` (structure + brand-ban greps + budget + score) gates "done." `playbook.jsonl` records winning angles and biases the next run; when Alex pastes real views/signups they OVERRIDE the predicted scores, so it learns what actually converts.

**Config (Alex's picks):** full auto-generate · **video-first, TikTok+Reels+Shorts only** (the algorithmic feeds that reach at 0 followers; Reddit/email/FB are optional toggles) · full repurposing kit per angle · predictive+real ROI signal. Seed burst 6-8 kits, then weekly 3. Fire it with "content-engine seed run" (first) or "run the content-engine loop" (weekly); then `node loops/content-engine/verify.mjs`.

**Gates:** never auto-posts (G3, manual publish; Reddit stays manual) · never auto-spends on ads (G-ADS) · credit-gated (G2). Higgsfield balance is 0, so it runs PRE-FLIGHT (produces every generation spec + all copy for free, halts with the exact credit cost) until Alex tops up and sets `credit_cap` + `generate: on` in STATE.

**Generation cost** (real Higgsfield pricing, 2026-07-14): image ≈ 2 credits · short video ≈ 5 cr (cheap model) to ~25 cr (premium Seedance) · voiceover small · posting free. The account has **no one-time credit packs** (subscription only): free 3-day trial = 100 cr at $0 (auto-charges $49/mo after unless cancelled) · PLUS = 1,000 cr/mo, $39 annual or $49 monthly (+VAT) · ULTRA = 3,000 cr/mo, $99 annual. A two-week video-first run (~10 kits: video + cover + VO each) ≈ 120-320 cr → the free trial covers a lean seed batch, one month of PLUS covers a full fortnight several times over. The `clipify` tool turns ONE real recorded demo into 10-20 subtitled clips in a single call (cheapest per-post).

**Boosting budget (paid amplification — overrides the P1 "$0 paid" stance; Alex's explicit call):** ~$35-70 for a 2-week test, **hard cap $100.** Sequence: week 1 = $0, post organically and let the algorithm surface the 1-2 videos that land; week 2 = boost ONLY that proven winner at $5-10/day (below ~$5/day the algorithm can't optimize). Use in-app boosts (TikTok **Promote** / Instagram **Reels boost**, min ~$5-6/day, one tap on an existing post); skip YouTube Shorts (needs full Google Ads). **Objective = signups to the waitlist/landing, never followers.** This is LEARNING money to find the real cost-per-signup, NOT scale money: thin LTV (~$8-30, they leave after the exam) caps how far paid can go, which is why the endorsed cap stays ~$100-150. The loop drafts the boost variant + budget recommendation (G-ADS); Alex runs Promote manually.
