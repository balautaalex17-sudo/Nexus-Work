# Secret Rotation Policy

Policy for rotating the server-side secrets that power Nexas Work. All of these live
as Vercel environment variables (project `nexus-work`, Settings → Environment
Variables) and in the local `.env.local` (gitignored). They are **user-managed**:
Claude/tooling cannot write Vercel env vars, so rotation is always a manual step by
the project owner.

## Secrets in play

| Secret | Used by | Blast radius if leaked |
| --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin client (account delete, shared caches, cron reads) | Full DB read/write, bypasses RLS — highest severity |
| `OPENROUTER_API_KEY` | All AI generation/grading/translation calls | Billed API abuse on our account |
| `AZURE_SPEECH_KEY` | TTS/STT/pronunciation (listening + speaking) | Quota drain on the Speech resource |
| `VAPID_PRIVATE_KEY` | Web Push signing (`web-push`) | Attacker can push notifications to our subscribers |
| `CRON_SECRET` | Authorizes `/api/push/dispatch` and `/api/learn/warm` cron routes | Attacker can trigger cron work (spam pushes, burn warm budget) |

## Cadence

- **Rotate annually** as routine hygiene (calendar reminder; stagger them so not all
  rotate the same day).
- **Rotate immediately** on any suspected exposure: a secret appearing in a commit,
  log, screenshot, pasted chat, or third-party breach.
- **Rotate immediately** when a contributor who had access to the Vercel dashboard
  or `.env.local` leaves the project.

## Rotation procedure

1. **Generate the new value** at the provider:
   - Supabase: Dashboard → Project Settings → API → rotate/generate a new secret key.
   - OpenRouter: dashboard → Keys → create new, then delete the old.
   - Azure Speech: Azure Portal → the Speech resource → Keys → regenerate Key 1/Key 2
     (regenerate one while the other stays live for zero downtime).
   - VAPID: `node -e "console.log(require('web-push').generateVAPIDKeys())"` — note
     this invalidates existing push subscriptions; rotate `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
     with it and expect subscribers to re-opt-in.
   - `CRON_SECRET`: any strong random string (e.g. `openssl rand -base64 32`); update
     the Vercel Cron config/callers to send the new Bearer value.
2. **Update in the Vercel dashboard** for **all scopes** (Production, Preview,
   Development) — a Production-only update leaves previews on the old value.
   Update `.env.local` to match.
3. **Redeploy.** Env changes only take effect on the next build of each target — push
   a commit (or an empty commit) to rebuild.
4. **Revoke the old value** at the provider once the new deploy is verified working.
   Never leave both valid longer than the verification window.

## Notes

- Secrets never get committed; `.env.local` stays gitignored.
- After rotating `SUPABASE_SERVICE_ROLE_KEY`, spot-check an admin path (e.g. the
  listening-audio cache upload) since it bypasses RLS and fails loudly if stale.
- Keep this doc updated when a new secret is introduced — adding an env var without
  a row here means it has no rotation owner.
