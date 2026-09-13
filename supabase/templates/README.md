# Nexas Work account emails

Nexas uses Supabase Auth for account links and Resend SMTP for delivery, following the sender setup used by SavaPass. The templates retain Nexas's paper background, green buttons, serif headings, and phone layout.

## Sender identities

The non-secret sender settings and subjects are in [sender.json](sender.json).

| Purpose | From |
| --- | --- |
| Signup, sign-in links, password resets, account notifications | Nexas Work <accounts@mail.nexaswork.com> |
| Future product messages | Nexas Work <updates@mail.nexaswork.com> |

Resend authorizes addresses on a verified domain; these are sending identities, not inboxes. The updates identity is reserved, with no automated campaign or new message trigger added. Supabase uses one default sender for its Auth emails. Receiving mail remains disabled.

## Activate delivery

1. Confirm [mail.nexaswork.com in Resend](https://resend.com/domains/04a0d0b5-5b06-43c4-a5e8-9fcae0067c05) shows **Verified**. Its DKIM TXT and return-path MX/TXT records were added in Vercel on 2026-09-13. Only records under the mail subdomain were added.
2. Create a Resend key with **Sending access** limited to **mail.nexaswork.com**. Keep the key out of this repository.
3. In [Supabase SMTP settings](https://supabase.com/dashboard/project/sixsfvbsfkokukszmoyt/auth/smtp), enter:
   - Sender name: `Nexas Work`
   - Sender email: `accounts@mail.nexaswork.com`
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: the scoped Resend API key
4. Enable and save custom SMTP only when all fields are complete. Keep open/click tracking disabled for account emails so security links are not rewritten.
5. Enable **Password changed** and **Email address changed** notifications after custom SMTP is active. They are separate switches in Supabase and are initially disabled.
6. Test signup and password reset using an explicitly authorized test inbox, then confirm delivery in Resend and follow the link from a second browser. Never put a password in an email.

This SMTP approach needs no new Vercel environment variable or Resend SDK in the app. Supabase creates the tokens and sends the selected template. Installing HTML alone does not configure delivery.

## Templates

Copy the complete HTML and the matching subject into [Supabase email templates](https://supabase.com/dashboard/project/sixsfvbsfkokukszmoyt/auth/templates). A Vercel deploy does not install these settings.

| Supabase template | Subject | File |
| --- | --- | --- |
| Confirm sign up | Confirm your Nexas Work account | [confirm-signup.html](confirm-signup.html) |
| Reset password | Reset your Nexas Work password | [recovery.html](recovery.html) |
| Magic link or OTP | Your Nexas Work sign-in link | [magic-link.html](magic-link.html) |
| Invite user | You are invited to Nexas Work | [invite.html](invite.html) |
| Change email address | Confirm your email change for Nexas Work | [email-change.html](email-change.html) |
| Reauthentication | Your Nexas Work verification code | [reauthentication.html](reauthentication.html) |
| Password changed | Your Nexas Work password was changed | [password-changed.html](password-changed.html) |
| Email address changed | Your Nexas Work email address was changed | [email-changed.html](email-changed.html) |

Templates for magic links, invitations, email changes, and reauthentication are available for their corresponding Supabase flows. The current login page still uses an email and password; no new sign-in method or email on every login was introduced.

## Account link contract

The deployed `/auth/callback` route verifies `token_hash` and creates the session. Signup and magic links use `type=email`, invitations use `type=invite`, email changes use `type=email_change`, and resets use `type=recovery&next=/reset-password/update`. This supports opening an email in another browser without the original browser's PKCE verifier.

The templates intentionally send account links to `{{ .SiteURL }}`, the canonical app URL, matching the existing callback design. Set the hosted Site URL to `https://nexaswork.com` (or its canonical www equivalent). A reset requested on a preview still opens the canonical app. To test another environment, use a separate Supabase test project with its own Site URL; do not redirect every production user's email to a preview.

Preserve existing redirect allow-list entries. Production entries must cover `https://nexaswork.com/auth/callback` and `https://nexaswork.com/auth/callback?next=/reset-password/update`, plus the www equivalents if used. Do not add broad wildcard origins merely for a template update.

Security notification templates use ordinary app links, not one-time tokens. Reauthentication contains `{{ .Token }}` and no sign-in button. The email-change notification uses `{{ .OldEmail }}`; the confirmation request uses `{{ .NewEmail }}`.

## Verification

- Local HTML previews at desktop and phone widths use only fictional accounts and a dummy token.
- Check action and fallback links match; recovery must target the password update screen.
- Check the hosted template after saving and confirm the subject persists.
- Delivery and inbox placement require a configured SMTP key and a real, authorized test inbox. Browser rendering alone does not establish email-client compatibility or delivery.

References: [Supabase templates](https://supabase.com/docs/guides/auth/auth-email-templates), [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Resend SMTP](https://resend.com/docs/send-with-smtp).
