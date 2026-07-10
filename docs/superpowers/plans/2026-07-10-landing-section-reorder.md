# Landing Section Reorder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resequence the landing page's sections into a single narrative arc (Hook → What → How → Depth → Why → Proof → Objections → Close) and move the `#how-it-works` scroll anchor from the Learn Showcase section to the "Your journey, one paper" section, so the hero's "See how it works" button lands on the actual exam-practice loop instead of the secondary Learn feature demo.

**Architecture:** Pure reorder of existing `<Section>` JSX blocks inside one file (`src/app/page.tsx`). No component, copy, or i18n changes. No new files.

**Tech Stack:** Next.js 15 App Router, TypeScript, Tailwind. No test runner in this repo — verification is `npx tsc --noEmit` plus a manual dev-server check.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-10-landing-section-reorder-design.md`
- No content, copy, or component changes — this is strictly a reorder + one `id`/`className` move.
- No new i18n keys.
- Verify with `npx tsc --noEmit` (this repo has no test runner; `npm run build` also type-checks per the project's CLAUDE.md).

---

### Task 1: Reorder landing page sections

**Files:**
- Modify: `src/app/page.tsx:198-323` (the section block between "Built for real exams" and the closing of "Close (conversion)", just before the `<footer>`)

**Interfaces:** None — no new exports, no prop/type changes. This task is self-contained.

- [ ] **Step 1: Apply the reorder**

Open `src/app/page.tsx`. Replace the entire block from the `{/* ───────────────── Built for real exams ───────────────── */}` comment through the closing `</Section>` of the "Close (conversion)" block (i.e. everything immediately before `<footer`) with the reordered version below. The only content changes are: (a) the `id="how-it-works"` and `className="scroll-mt-24"` move from the Learn Showcase `<Section>` to the Journey `<Section>`, and (b) one comment is added/edited on each of those two sections to explain why. Every other block is unchanged, just relocated.

Old order: Built for real exams → Learn showcase → Fresh every time (marquee) → Your journey → Speaking → Differentiator → Scope stats → FAQ → Close.

New order: Built for real exams → Your journey (`id="how-it-works"`) → Speaking → Learn showcase → Differentiator → Fresh every time (marquee) → Scope stats → FAQ → Close.

```tsx
      {/* ───────────────── Built for real exams ───────────────── */}
      <Section maxWidth="2xl" spacing="default">
        <Reveal className="mb-8 text-center md:mb-10">
          <p className="eyebrow">{t("exams.eyebrow")}</p>
        </Reveal>
        <ExamConstellation />
      </Section>

      {/* ───────────────── Your journey, one paper ───────────────── */}
      {/* id="how-it-works": this is what the hero's "See how it works" button
          scrolls to — the actual step-by-step exam-practice loop. Moved
          ahead of Speaking/Learn Showcase so the core loop is explained
          before the deeper features. */}
      <Section maxWidth="2xl" spacing="default" id="how-it-works" className="scroll-mt-24">
        <Reveal className="mb-10 md:mb-14">
          <p className="eyebrow mb-3 md:mb-4">{t("journey.eyebrow")}</p>
          <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("journey.heading")}
          </h2>
        </Reveal>
        <JourneyShowcase />
      </Section>

      {/* ───────────────── Speaking that speaks back ───────────────── */}
      <Section maxWidth="2xl" tone="stone" spacing="default">
        <Reveal className="mb-10 md:mb-14">
          <p className="eyebrow mb-3 md:mb-4">{t("speaking.eyebrow")}</p>
          <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("speaking.heading")}
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <SpeakingShowcase />
        </Reveal>
      </Section>

      {/* ───────────────── Learn showcase (interactive demo) ───────────────── */}
      {/* maxWidth 3xl (screen-2xl): the demo band runs wider than the rest of
          the page — the interactive app window is this section's whole point.
          No id/scroll-mt-24 here — "See how it works" now anchors to the
          Journey section above, which is the actual step-by-step exam loop.
          This section is the "there's more than pass/fail" reveal, placed
          right before the differentiator band. */}
      <Section maxWidth="3xl" spacing="sm">
        <LearnShowcase initialLive={demoArticles} />
      </Section>

      {/* ───────────────── Differentiator band ───────────────── */}
      <Section maxWidth="xl" tone="moss" spacing="lg">
        <Reveal className="text-center">
          <p className="mx-auto max-w-3xl font-display text-xl font-semibold leading-snug tracking-tight md:text-[1.75rem]">
            {t("differentiator.text")}
          </p>
        </Reveal>
      </Section>

      {/* ───────────────── Fresh every time (marquee) ───────────────── */}
      <Section maxWidth="3xl" spacing="sm">
        <Reveal className="mb-6 text-center">
          <p className="eyebrow">{t("marquee.eyebrow")}</p>
        </Reveal>
        <FreshMarquee />
      </Section>

      {/* ───────────────── Scope stats ───────────────── */}
      <Section maxWidth="xl" spacing="default">
        <Reveal>
          <div className="grid grid-cols-2 gap-6 rounded-[2rem] border border-[#E6DCCD] bg-[#FEFEFA] px-6 py-10 md:grid-cols-4 md:gap-8 md:px-12 md:py-12">
            {STATS.map((stat) => (
              <div key={stat.key} className="text-center">
                <p className="font-display text-3xl font-bold md:text-4xl" style={{ color: stat.color }}>
                  {typeof stat.value === "number" ? <CountUp value={stat.value} suffix={stat.suffix} /> : stat.value}
                </p>
                <p className="mt-2 text-sm font-bold text-[#2C2C24]">{t(`stats.${stat.key}.label`)}</p>
                <p className="text-xs text-[#A6A192]">{t(`stats.${stat.key}.sub`)}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* ───────────────── FAQ ───────────────── */}
      <Section maxWidth="xl" spacing="default">
        <Reveal className="mb-10 text-center md:mb-14">
          <p className="eyebrow mb-3 md:mb-4">{t("faq.eyebrow")}</p>
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("faq.heading")}
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <FaqAccordion />
        </Reveal>
      </Section>

      {/* ───────────────── Close (conversion) ───────────────── */}
      <Section maxWidth="2xl" spacing="lg" className="overflow-hidden">
        <BlobField
          animate
          blobs={[
            { shape: 4, color: "#5D7052", size: 460, top: "-120px", right: "-120px", opacity: 0.16 },
            { shape: 1, color: "#C18C5D", size: 360, bottom: "-160px", left: "-100px", opacity: 0.16 },
          ]}
        />
        <Reveal className="text-center">
          <p className="eyebrow mb-3 md:mb-4">{t("cta.eyebrow")}</p>
          <h2 className="mx-auto mb-5 max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:mb-6 md:text-4xl">
            {t.rich("cta.heading", {
              br: () => <br />,
              accent: (chunks) => <span className="text-[#5D7052]">{chunks}</span>,
            })}
          </h2>
          <p className="lede mx-auto mb-8 max-w-xl md:mb-10">{t("cta.lede")}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg">
                {t("cta.startFirstPaper")}
                <ArrowIcon />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" size="lg">
                {t("cta.haveAccount")}
              </Button>
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="mt-14">
          <p className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-display text-[15px] font-semibold tracking-wide text-[#BBB4A6]">
            {["KET", "PET", "FCE", "CAE", "CPE", "IELTS", "TOEFL", "DELE", "DELF"].map((code) => (
              <span key={code}>{code}</span>
            ))}
          </p>
        </Reveal>
      </Section>
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors (this task changes JSX order only, no type surface changed).

- [ ] **Step 3: Manual verification**

Run: `npm run dev` (log to `./active/dev-server.log` / `./active/dev-server.err.log`, per this repo's convention — never the project root)

In a browser (or via the project's headless-CDP probe pattern), load `/` and confirm:
1. Section order top-to-bottom is: Hero → Built for real exams → Your journey → Speaking → Learn showcase → Differentiator → Fresh every time → Scope stats → FAQ → Close.
2. Clicking the hero's "See how it works" link scrolls to the "Your journey, one paper" section (not Learn Showcase).
3. No visual regressions at the section boundaries (background tones/spacing look intact — `tone="stone"` on Speaking and `tone="moss"` on Differentiator should render as before, just in new positions).

- [ ] **Step 4: Commit**

```bash
git add src/app/page.tsx
git commit -m "refactor(landing): reorder sections into hook->what->how->depth->why->proof arc

Co-Authored-By: Claude <noreply@anthropic.com>"
```
