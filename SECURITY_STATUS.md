# Nesty — Security & Fix Status

**Last verified live: 2026-08-29.** Every "live status" below was re-tested against production on that date, not carried over from when the change was made.

---

## 1. How this started

A customer (יוליה) emailed: *"אני לא מצליחה להסיר את עצמי מרשימת התפוצה. יש לכם שגיאה."* — she couldn't unsubscribe. Investigating that one complaint uncovered a broken unsubscribe endpoint, then a live PII breach, then a full two-repo audit.

---

## 2. What the checks found

### 2.1 The original complaint — unsubscribe was dead for everyone
The `unsubscribe` edge function was deployed with `verify_jwt: true`. Supabase's gateway rejects the request **before your code runs**, so every unsubscribe click from every email returned `401 UNAUTHORIZED_NO_AUTH_HEADER`.

- Broken since **2026-07-30 11:36 UTC** — a bulk redeploy swept the functions; `email-click` got `--no-verify-jwt` 15 seconds later, `unsubscribe` didn't.
- **27 days**, ~819 marketing emails sent with a dead unsubscribe link.
- In the **final 24h alone, 6 women** clicked and were bounced. Only one wrote in. (Logs retain 24h, so the prior 27 days are unrecoverable — there were almost certainly more.)
- Also broke Gmail's native one-click unsubscribe (RFC 8058 `POST`).
- Legal exposure under חוק התקשורת תיקון 40.

### 2.2 Live PII breach — anyone with the public anon key
The anon key ships in the web bundle **and** the Chrome extension. RLS was *enabled* on every table, but several policies were `USING (true)`. Each of these was confirmed by actually pulling the data:

| Exposed | Detail |
|---|---|
| **673 profiles** | email, phone_number, due_date, names |
| **All purchases** | buyer_email, buyer_phone, gift_message, confirmation_token |
| **`registries`** | home addresses (street/city/apt/postal/phone), ignoring `address_is_private` |
| **`nesty_outreach`** view | pregnant women + phones + due dates + **ready-made `wa.me` links and message text** |
| **`dashboard_access`** | the admin email list |

Root cause worth remembering: **RLS-enabled ≠ RLS-safe.** A `USING (true)` policy is an open door.

### 2.3 Privilege escalation — dashboard RPCs
~19 `SECURITY DEFINER` analytics functions (`get_people_list`, `get_gift_giver_insights`, `get_dashboard_overview`, …) have `EXECUTE` granted to `authenticated` and **none gate on `is_dashboard_admin()`**. Any customer who signs up can call `get_people_list()` and pull every user's email/name/due_date.

### 2.4 Two-repo code audit
57 verified findings → 45 after dedup. Hand-checking the four "High" items corrected the audit itself:
- ❌ **Refuted:** "weekly-email outage landmine / deployed ≠ source" — deployed is byte-identical to source and emails are sending. The audit's #1 "fix today" was wrong.
- ❌ **Refuted:** "anon can call `get_people_list`" — anon EXECUTE is revoked live. It's *authenticated* users.
- ❌ **Refuted:** "`is_dashboard_admin()` defined nowhere" — it exists and is used by policies.
- ⚠️ **Corrected:** `extract-product` *does* re-check the host after redirects; the real gap is lexical hostname vs resolved IP.

### 2.5 Two bugs found by double-checking my own work
- **Duplicated heading on every public registry** — *caused by my own RLS fix.* Visitors saw **"הרשימה של הרשימה של Hila"**.
- **Registry view tracking recorded almost nothing** (pre-existing). `navigator.sendBeacon` always sends credentials, and `Access-Control-Allow-Origin: *` is illegal on a credentialed response, so browsers discarded every beacon. 18 rows all-time / 3 in a week, while the dashboard's Registry Traffic panel is built on that table.

---

## 3. Changes made — and their live status

| # | Change | Where | Live status (re-verified 2026-08-29) |
|---|---|---|---|
| 1 | **`unsubscribe` redeployed with `--no-verify-jwt`** (identical code, flag only) | edge fn v6 | ✅ `400` on bad sig (code runs), real signed link `302`s to `/unsubscribed`, Gmail one-click `POST` works |
| 2 | **6 failed opt-outs honored** — יוליה + ציפורה, עינבל, Shira, רעות, מרים | DB | ✅ all `marketing_emails=false`, timestamped |
| 3 | **יוליה's account deleted** (she also asked for erasure) | DB | ✅ profile + `auth.users` gone, registry cascaded. `email_logs` rows kept as spam-law audit trail |
| 4 | **Anon PII lockdown** — column-scoped grants on `anon` only | DB | ✅ profiles / purchases / outreach views → `401`; `dashboard_access` → `[]`; public reads still work |
| 5 | **S3 — `email_logs` INSERT policy dropped** | DB | ✅ anon forge → RLS violation; service-role writers unaffected (`rolbypassrls=true`) |
| 6 | **S1 — `send-email` open relay closed** (`d3f38e0`) | edge fn + frontend | ✅ all 5 spoof attempts refused; real gift notification with hostile `to` delivered to the true owner |
| 7 | **Registry heading fixed** (`0c89018`) | frontend | ✅ renders "הרשימה של Hila" on production, logged out |
| 8 | **`track-registry-view` CORS fixed** (`0c89018`) | edge fn | ✅ echoes origin + `Allow-Credentials`; refuses unknown origins; **7 views recorded since the fix vs 3 in the whole prior week** |
| 9 | **S4 — 20 dashboard RPCs admin-gated** (rename-and-wrap; originals untouched) | DB | ✅ admin JWT gets full data (650 users); customer JWT + anon get `42501`; all 20 `__inner` unreachable |
| 10 | **S5 — public registry reads via `get_public_registry(slug)`** (`60450fc`) | DB + frontend | ✅ addresses masked server-side; `registries` no longer anon-selectable; **countdown restored** ("55 ימים למועד המשוער" live) |

**Git:** `d3f38e0` and `0c89018` are committed **and pushed**; both GitHub Pages deploys ran green. Working tree has no uncommitted changes to shipped code.

### What the fixes did *not* break (verified)
- Public registry pages, item lists, gift-purchase flow, buyer social proof
- Public contact form (also used by the Chrome extension)
- Onboarding welcome + admin notification emails
- Cron/service-role senders (weekly, nudges, price alerts)

---

## 4. In progress

**Nothing is mid-flight.** No half-applied migration, no undeployed code. Everything above is finished and verified; everything below is untouched.

---

## 5. Still to do

### Security — open

| ID | Issue | Reach | Effort |
|---|---|---|---|
| ~~S5~~ | ~~65 private home addresses sent to anon~~ | — | ✅ **fixed 2026-08-29** |
| ~~S4~~ | ~~Dashboard RPCs callable by any customer~~ | — | ✅ **fixed 2026-08-29** |
| ~~S2~~ | ~~`extract-product` SSRF (lexical host check)~~ | — | ✅ **fixed 2026-08-29** — resolves DNS and validates every redirect hop |
| S6 | Cron/admin edge fns have no in-code authz — anon can fire a whole-userbase campaign | anon key | edge fns |
| S7 | `send-weekly-emails` unauthenticated `{user_id}` re-send (email-bomb) + `{test:{email}}` to any address | anon key | edge fn |
| S8 | `send-email` reflects unescaped user input into email HTML | — | edge fn |
| S9 | `check-prices` blind SSRF on user-set `original_url` | — | edge fn |
| S16 | `dashboard_access` still readable by every *authenticated* user (anon path closed) | logged-in | SQL |
| S12–S18 | `javascript:` URL stored XSS; invite IDOR; OAuth tokens + gift-giver PII in `console.log`; mutable `search_path`; `pg_net` in public; leaked-password protection off | mixed | mixed |

**Important corrections to the audit's advice:**
- **S4 needs in-body `is_dashboard_admin()` gates, not a grant flip** — the dashboard signs in as plain `authenticated`, same as a customer, so there's no role to separate them by.
- **Do NOT blanket-revoke the dashboard matviews (S11).** `useDashboardData.ts` reads `mv_*` directly; a revoke blanks the Overview and Funnel pages.

### Resolved
The public **"ימים למועד המשוער" countdown** is back (live: *"55 ימים למועד המשוער"*). The per-slug RPC made it safe — it can't be enumerated, so returning `due_date` no longer re-creates the scrapeable name+due-date set.

### Correctness bugs (verified, unfixed)
- ~~**User Journey Timing crashed on every call**~~ — ✅ **fixed 2026-08-29** (`b0c8084`). Now returns 38 share-by-week buckets peaking at weeks 20–31.
- **3 dashboard KPIs still wrong:** Activation Rate denominator inflated (counts item-havers, not signups); `platform_gmv` ignores `period_end` so the trend badge compares mismatched windows; "Yesterday" preset is a zero-width window showing all zeros.
- **3 email bugs, same family as the dedup one you already fixed:** `logNudge` swallows its insert error (daily repeat nudges); `send-feature-drop` unchecked dedup read (can re-blast a campaign); price-alert cooldown armed *before* the send (a failed send silences it 7 days).
- `quantity_received` increment is non-atomic and swallows failures (oversell / item stays re-purchasable).

### Lean / perf
- **Extension and website disagree on price parsing** — `content.js` lacks the comma-strip, so `"1,299"` → `1299` on the site but `1` in the extension.
- Unused deps (`@lucide/lab`, `class-variance-authority`), ~10 dead exports, N+1 loops in crons, dashboard Pivot `select('*')`.

### Data-minimization (GDPR — identifiable pregnant women)
- `profiles.landing_page` / `landing_referrer` store full ad-click URLs (`fbclid`) + referrer forever, **never read**.
- **`delete-account` leaves the user's email** in `collab_events`, `email_logs` (plaintext in `dedupe_key`), `email_events` — right-to-erasure gap that applied to יוליה's deletion.
- Gift-giver PII kept in cleartext indefinitely; raw phone numbers collected for a WhatsApp feature with no send path; `email_events`/`registry_views` store raw user-agents with no retention.

---

## 6. Two operational rules worth keeping

1. **`verify_jwt` is not sticky.** It's a per-deploy argument defaulting to `true`. Any redeploy that omits `--no-verify-jwt` silently re-breaks a public endpoint, with no error at deploy time and no alert. Public endpoints that must stay `false`: `unsubscribe`, `email-click`, `email-open`, `collab-redirect`, `collab-open`, `track-registry-view`. Check after every deploy:
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" "https://wopsrjfdaovlyibivijl.supabase.co/functions/v1/unsubscribe"
   ```
   Expect `400` (code ran). `401` means the flag was lost again.

2. **After any grant/RLS tightening, trace the UI paths that read those columns.** DB-side verification proves the hole is closed but says nothing about what stopped working — a graceful `|| ''` fallback turns a permission error into a silently disabled feature. That's exactly how the duplicated heading and the skipped owner-notification emails happened. Also: **run `npm run build`, not just `tsc --noEmit`** — tsc missed the stale field reads that the build caught.
