# Preview / Demo Verification Checklist

Run top-to-bottom before a demo, or when something looks broken. Ordered by how
often it's the actual culprit. IDs: project `prj_zRZzAK6Xtag2qHmrBx1zkE5gx90W`,
team `team_0qoJuwzkg8jKIm17o3pRuwB0`, Supabase ref `sixsfvbsfkokukszmoyt`.

---

## 0. Right URL / deployment — CHECK THIS FIRST (most common false alarm)

Audio lives on different branches with different providers. Old branch URLs keep
serving their OLD (broken) provider forever.

- [ ] The URL you (and every tester) have open contains **`feat-azure-speech-migration`**.
      That is the only branch with working Azure audio + Speaking Parts 1-4.
- [ ] You are NOT on `feat-speaking-simulator` or `feat-elevenlabs-listening-audio`
      — those use **ElevenLabs**, whose quota is dead → permanent "Audio unavailable".
- [ ] Close stale tabs. If a tester reports failure, ask them to paste their URL first.
- [ ] Remember `master` / `examcraft-ai.vercel.app` (production) has **no audio feature** yet.

Working URL:
`https://nexus-work-git-feat-azure-speech-migration-alex-2027s-projects.vercel.app`
Test login: `test@nexuswork.app` / `NexusDemo2026!`

---

## 1. Azure Speech (the audio engine)

Pull your key from `.env.local` (`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION=eastus`).

- [ ] **Key valid** — `voices/list` returns 200:
  ```bash
  curl -s -o /dev/null -w "%{http_code}\n" \
    -H "Ocp-Apim-Subscription-Key: $KEY" \
    "https://eastus.tts.speech.microsoft.com/cognitiveservices/voices/list"
  ```
- [ ] **Synth works AND is fast** — a ~2750-char block must return 200 in **<15s**.
      60s+ means a DragonHD/`NeuralHD` voice slipped back in (it times out on F0):
  ```bash
  curl -s -o /tmp/t.mp3 -w "HTTP %{http_code} time=%{time_total}s\n" -X POST \
    -H "Ocp-Apim-Subscription-Key: $KEY" -H "Content-Type: application/ssml+xml" \
    -H "X-Microsoft-OutputFormat: audio-48khz-96kbitrate-mono-mp3" -H "User-Agent: nexus-work" \
    --data "<speak version='1.0' xml:lang='en-GB'><voice name='en-GB-SoniaNeural'>test</voice></speak>" \
    "https://eastus.tts.speech.microsoft.com/cognitiveservices/v1"
  ```
- [ ] **No DragonHD in use** — `grep -rn "DragonHD" src/` shows only the remap map in
      `tts.ts` + comments, never an active voice default. Voice tiers used: Multilingual > standard neural.
- [ ] **F0 quota headroom** — free tier ≈ 0.5M chars/month ≈ ~180 fresh exercises.
      Audio is content-hash cached (synth once per exercise, served to all), so user
      count doesn't multiply it. If exhausted, upgrade the Azure resource F0 → S0.

---

## 2. Env vars in Vercel (set for ALL Environments scope)

Read decrypted values via `GET /v9/projects/{id}/env/{envId}` (needs a Vercel token).
`type: "sensitive"` returns empty — that does NOT mean unset.

- [ ] `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` — **missing on preview = BUILD fails**
- [ ] `SUPABASE_SERVICE_ROLE_KEY` — missing = audio Storage upload 404/401
- [ ] `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION` — missing = no audio
- [ ] `OPENROUTER_API_KEY` — missing = no generation
- [ ] `OPENROUTER_MODEL` = `anthropic/claude-haiku-4.5` (strict/default model: retries, UoE parts, key-check fallback)
- [ ] `OPENROUTER_GENERATION_MODEL` = `google/gemini-3.5-flash` (fast first-attempt gen; this is the speed knob)
- [ ] `OPENROUTER_KEY_CHECK_MODEL` = `anthropic/claude-sonnet-4.6` (answer-key judge)
- [ ] Env changes only apply on the **next deploy** of each target (push to rebuild).

---

## 3. Supabase

- [ ] Project not paused — `list_projects` shows `ACTIVE_HEALTHY` (free tier auto-pauses
      after ~1 week idle; symptom = blank page + `ENOTFOUND <ref>.supabase.co`).
- [ ] Migrations applied — `list_migrations` matches `supabase/migrations/` (esp. the
      `history_part_check` constraint + `explanations`/`speaking_feedback` columns).
- [ ] Storage buckets exist: `listening-audio` (public), `speaking-media` (public),
      `speaking-recordings` (private).

---

## 4. Vercel deploy health

- [ ] Latest deploy for the branch is **READY** (not ERROR/BUILDING) — `list_deployments`.
- [ ] **Isolate logs to YOUR deployment** before believing an error is yours:
  ```
  get_runtime_logs deploymentId=<your dpl_…> level=[error] since=20m
  ```
  Logs aggregate across ALL preview deployments — a "still broken" error is often a
  stale branch. A single-deployment result prints a `Deployment / Branch` header.
- [ ] Local `npm run build` green before every push (protects build minutes).

---

## 5. Auth & core flows (click-through)

- [ ] Login with the test user works.
- [ ] Generate one of each: Reading, Use of English, Listening (audio plays), Writing,
      Speaking (mic prompt appears, examiner speaks).
- [ ] Submit → review renders, explanations show, mistakes log updates.
- [ ] Dashboard / Diagnostics / Today / Review / Plan pages load.

---

## Quick triage when "Audio unavailable" appears

1. **Check the URL** (Section 0) — wrong branch is the #1 cause.
2. Filter logs to your deploymentId (Section 4). Zero errors there = it's working;
   the failure is another tab/deployment.
3. If your deploy DOES error: full-text probe the message (`query="quota"`, `"401"`,
   `"timeout"`, `"upload"`) — but the MCP search is unreliable for multi-word/whole
   tokens, so confirm with a local `curl` repro of the actual Azure call.
4. Browser-only blocks that server tests miss: CSP `media-src`, `Permissions-Policy`
   `microphone=(self)` — check the browser console, not curl.
