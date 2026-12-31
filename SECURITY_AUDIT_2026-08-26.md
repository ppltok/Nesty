# Nesty Security & Code Audit — 2026-08-26

Two repos (`nesty-web` + `nesty-dashboard`), the Chrome extension, and the live Supabase project (`wopsrjfdaovlyibivijl`). Findings were produced by a multi-agent audit **and then hand-verified against the live DB and actual code** — corrections from that verification are marked ✅verified / ❌refuted.

---

## 0. ALREADY FIXED & VERIFIED (applied to prod today)

Anon-facing PII exfiltration via `USING(true)` RLS + the public anon key (which ships in the web bundle and extension). Closed with column-scoped grants on the `anon` role only:

| Was downloadable by anyone with the anon key | Now |
|---|---|
| `profiles` — 673 emails, phones, due dates | anon → `401`; only `first_name`/`avatar` |
| `purchases` — buyer emails, gift messages, tokens | anon → `401`; only `buyer_name`/`status` for social proof |
| `nesty_outreach` / `nesty_monday_rows` views — women + phones + WhatsApp spam links | anon/authenticated → `401` |
| `dashboard_access` — admin email list | anon → empty |

Verified: exploit curls now `401`; public registry + gift flow still load.

---

## 1. SECURITY — still open (verified)

### High

- **S1 — `send-email` is an unauthenticated open email relay.** ✅verified
  `nesty-web/supabase/functions/send-email/index.ts:289` → `recipient = to` straight from the request body; **zero** `getUser()`/authz checks in the whole file; sends `to:[recipient]` at :1290. Any anon-key holder sends a Nesty-branded email (e.g. "someone bought from your registry") to any address. → phishing on your verified domain, Resend quota drain, sender-reputation damage.
  **Fix:** derive `to` server-side from the owner/purchase row; require `getUser()` for user-triggered types and a shared secret for cron/service types.

- **S2 — `extract-product` SSRF: host guard is lexical-only.** ✅verified (redirect *is* re-checked — agent missed that — but the lexical gap is real)
  `extract-product/index.ts:15` `isPrivateHostname()` only inspects the hostname string. A public domain with an A-record pointing at `169.254.169.254` / `127.0.0.1` passes both the pre-check and the post-redirect check, and the internal response body is returned verbatim. Auth = anon key.
  **Fix:** `Deno.resolveDns`, reject private/reserved/link-local resolved IPs, pin the connection, re-validate each redirect hop. Reuse for `check-prices`, `validate-images`, `refresh-recommended-prices`.

- **S3 — `email_logs` INSERT policy is `WITH CHECK (true)`.** ✅verified live (`anon` has INSERT)
  `nesty-dashboard/sql/007_email_marketing.sql:83`. Anon can forge rows: a `(recipient_email, email_type)` row makes `send-feature-drop` skip a victim forever (suppression); bulk `status='clicked'/'bounced'` corrupts `get_email_metrics`.
  **Fix:** restrict INSERT `TO service_role` (or drop the policy — service role bypasses RLS).

- **S4 — Dashboard analytics RPCs are callable by any signed-up user (privilege escalation).** ✅verified live — **but authenticated, NOT anon** (audit said anon; live shows `anon_exec=false`, `auth_exec=true` for all)
  `get_people_list`, `get_gift_giver_insights`, `get_dashboard_overview`, `get_pregnancy_timeline`, `get_user_segments`, `get_growth_metrics`, `get_email_metrics`, `get_registry_economics`, `get_user_journey_timing`, `get_tier_funnel`, `get_collab_*`, `get_extension_metrics`, `refresh_dashboard_views`. All `SECURITY DEFINER`, `EXECUTE` to `authenticated`, none gate on `is_dashboard_admin()`. Any customer who registers can call `get_people_list()` → every user's email/name/due_date/feeling.
  **Fix (one migration):** `REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated` + add `IF NOT public.is_dashboard_admin() THEN RAISE EXCEPTION 'admin only'; END IF;` to each. NOTE: `is_dashboard_admin()` **does** exist live (audit said "defined nowhere" — ❌refuted); it's used by policies today. The dashboard calls these as admins, so gating won't break it.

- **S5 — `registries` home addresses leak to anon.** ✅verified (my finding)
  65 registries have `address_is_private=true` yet the address (`street/city/apt/postal/phone`) is still sent to anon over the wire (app hides it client-side); 2 non-public registries are also anon-readable. Needs a view + a ~3-line `PublicRegistry.tsx` repoint (address only when `address_is_private=false AND is_public=true`).

### Medium
- **S6** — cron/admin edge fns (`send-feature-drop`, `nudge-invitation`, `send-nudge-emails`, `notify-abandoned-signups`, `validate-images`, `sync-resend-emails`, `refresh-recommended-prices`) do no in-code authz → anon can fire a whole-userbase campaign. Fix: shared `X-Cron-Secret` header.
- **S7** — `send-weekly-emails:1250` unauthenticated `{user_id}` re-send (email-bomb, no cap) + `{test:{email}}` to any address. Fix: gate behind cron/service secret.
- **S8** — `send-email` reflects unescaped user input into email HTML (`:571` contact form, `:677` img src, `:708` buyer mailto). Fix: central `escape()` + scheme-validate href/src.
- **S9** — `check-prices:485` blind SSRF on user-set `item.original_url` (service-role cron). Fix: same DNS-resolving guard as S2.
- **S10** — `refresh_dashboard_views()` ungated `SECURITY DEFINER` → 7× `REFRESH MATERIALIZED VIEW` amplification DoS. (authenticated per S4). Fix: revoke + cron-only.
- **S11** — dashboard materialized views (`mv_store_breakdown`, `mv_funnel_snapshot`, `mv_daily_signups`, …) selectable by anon/authenticated (matviews can't carry RLS). Fix: `REVOKE SELECT ... FROM anon, authenticated` (frontend uses RPCs, not the matviews directly).

### Low (selected)
- **S12** — Stored `javascript:` URL in `item.original_url` rendered as `<a href>` on the shared Dashboard (`Dashboard.tsx:1014`) → token theft by a registry co-member. Fix: scheme-validate on save + render.
- **S13** — `accept-invitation:184` doesn't bind acceptor to `invited_email` (IDOR): a forwarded invite token lets any account seize co-parent access (home address + gifts). Fix: require `user.email === invitation.invited_email`.
- **S14** — OAuth access/refresh tokens `console.log`'d on every Google sign-in (`AuthCallback.tsx:45`). Fix: log pathname only.
- **S15** — gift-giver PII `console.log`'d on the public registry (`PurchaseModal.tsx:239`). Fix: remove/DEV-gate.
- **S16** — `dashboard_access` readable by every authenticated user (I only closed the anon path). Fix: scope SELECT `USING (email = auth.jwt()->>'email')`.
- **S17** — extension error modal puts `error.message` into `innerHTML` (`content.js:270`, PLAUSIBLE). Fix: `textContent`.
- **S18** — mutable `search_path` on ~15 `SECURITY DEFINER` funcs; `pg_net` in public schema; leaked-password protection off (Supabase advisors). Fix: `SET search_path`, move extension, enable HIBP.

---

## 2. BUGS / correctness (verified)

- **B1 — ❌REFUTED.** Audit claimed the weekly-email atomic-claim ships a broken `.update().or().select()` shape and deployed differs from source. **False:** deployed == source (byte-identical claim block using `.maybeSingle()`), and weekly emails are delivering today. No landmine. No action.
- **B2 (M)** — `PurchaseModal.tsx:255,265` `quantity_received` increment is non-atomic (concurrent buyers oversell) AND a failed UPDATE is swallowed (item stays re-purchasable). Fix: move increment into one server-side RPC/trigger; treat failure as fatal.
- **B3 (M)** — `send-feature-drop:303` pre-send dedup read is unchecked → a transient error re-emails the whole campaign. Fix: abort on read error (mirror `dedupFailures`).
- **B4 (M)** — `_shared/nudge-log.ts:83` `logNudge` swallows its insert error → daily duplicate nudges (the Supherb-incident class). Fix: return error, non-23505 fatal; add `dedupe_key` + unique index.
- **B5 (M)** — `check-prices:688` price-drop cooldown row is inserted *before* the send → a failed send suppresses the alert for 7 days. Fix: insert only inside `if (emailResponse.ok)`.
- **B6 (M)** — `nesty-dashboard/sql/013_user_journey_timing.sql:105` `EXTRACT(DAY FROM (date - date))` is a parse error → the whole User-Journey-Timing section silently renders nothing. Fix: `FLOOR(EXTRACT(EPOCH FROM (due_date - shared_at))/604800)`.
- **B7 (M)** — `006_growth_metrics.sql:31` Activation-Rate denominator counts item-havers, not signups → rate inflated. Fix: LEFT JOIN items.
- **B8 (M)** — `016_owner_vs_external_gifts.sql:91` `platform_gmv` ignores `period_end` → trend badge compares mismatched windows. Fix: add `WHERE i.created_at <= period_end`.
- **B9 (M)** — `DateRangeContext.tsx:19` "Yesterday" preset is a zero-width window → every metric shows 0. Fix: end-of-day end.
- **B10 (L)** — `send-nudge-emails:656` checklist+share workers skip the cross-type `nudgedToday` guard → two nudges in one run.
- **B11 (L)** — Dashboard milestone/celebration toasts re-fire within a session (stale local baseline).
- **B12 (L)** — `Checklist.tsx:207` first-check INSERT drops `checked_at` (NULL → excluded from analytics index).
- **B13 (L)** — duplicate `get_tier_funnel` 0-arg + 2-arg overloads coexist (latent ambiguity). Drop the 0-arg.

---

## 3. LEAN / dead code

- **L1 (M)** — product-extraction logic hand-duplicated & **already drifting**: `content.js` lacks the comma-strip, so `"1,299"` → `1299` on the site but `1` in the extension. Fix: bundle `productExtraction.ts` extractors into `content.js` at build, or add a byte-for-byte sync test.
- **L2 (L)** — unused deps: `@lucide/lab`, `class-variance-authority` (nesty-web); `class-variance-authority` (dashboard).
- **L3 (L)** — dead exports/files: 5 tracking wrappers in `utils/tracking.ts`; `formatPrice`, `getProgressPercentage`, `clearStoredAttribution`; `useDailyGifts`+`DailyGifts`, `formatChange`, `TIER_ORDER` (dashboard); Vite starter `assets/react.svg`. (Keep `clearAllNestyData` + `trackCollab.ts` — both have intent.)

## 4. PERFORMANCE
- **P1 (L)** — dashboard Pivot page `select('*')` on profiles/registries/items, pivots client-side. Fix: narrow columns or a pre-pivot RPC.
- **P2 (L)** — N+1 per-row loops in crons (`check-prices:738`, `send-weekly-emails:404`, `nudge-invitation:261`, `send-nudge-emails:620`, `notify-abandoned-signups:60`). Bounded volumes; batch with `.in()`.

## 5. DATA-MINIMIZATION (GDPR-relevant — identifiable pregnant women)
- **D1 (M)** — `profiles.landing_page`/`landing_referrer` store full ad-click query strings (`fbclid`/`gclid`) + referrer, verbatim, forever, **never read**. Fix: store `pathname` only; drop referrer.
- **D2 (M)** — `delete-account` leaves the user's email in `collab_events`, `email_logs` (+ plaintext in `dedupe_key`), `email_events` — right-to-erasure gap. Fix: also scrub those, or `ON DELETE CASCADE`.
- **D3 (L)** — gift-giver PII in `purchases` kept in cleartext forever. Fix: null buyer PII N months post-confirmation.
- **D4 (L)** — `email_events` stores raw `user_agent` + full URLs, no retention, uncommitted DDL. Fix: coarse UA, 90–180d purge, include in deletion.
- **D5 (L)** — `registry_views` stores anon viewers' UA + referrer for a plain view count. Fix: drop UA, add retention.
- **D6 (L)** — raw phone numbers collected for a WhatsApp feature with **no send path yet** (+ echoed into admin email). Fix: defer collection or retention-bound; stop forwarding raw number.
- **D7 (L)** — `extraction_reports` keeps full pasted URLs (often with the user's own session params) + unbounded scraped JSONB forever. Fix: store hostname + error_type, strip query strings, purge blob after review.

---

### Audit corrections (from hand-verification)
- ❌ B1 "weekly-email landmine / deployed≠source" — false; identical & working.
- ❌ S4 "anon can call `get_people_list`" — false; anon EXECUTE is revoked live. It's **authenticated** users.
- ❌ "`is_dashboard_admin()` defined nowhere" — false; it exists live and is used by policies.
- ⚠️ S2 "internal response returned verbatim, redirects unchecked" — redirects *are* re-checked; the real gap is lexical (hostname) vs resolved-IP.
