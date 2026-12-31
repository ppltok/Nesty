---
name: gift-from-nesty
description: Generate the full "Nesty gifts you a discount" partner-perk journey for a brand that has agreed to give Nesty users a discount code — an in-app popup, an in-app gifts-page card, a welcome gift email, and a 3-days-left "last call" reminder email — all co-branded, Hebrew RTL, on Nesty's design system, rendered to PNGs for sending to the partner contact. Use when the user says "make a gift from Nesty for <brand>", "build the gift campaign / perk for <brand>", "we signed <brand>, create the user-journey mockups", or wants the popup/email/in-app card for a partner discount. NOT for pitching a new brand (use new-company-offer for that).
license: MIT
---

# Gift from Nesty — partner perk journey

When a brand agrees to give **all Nesty users** an exclusive discount, Nesty surfaces it as a *gift*: an in-app popup + a card on the gifts page, a welcome email, and a last-call reminder. This skill reproduces that 4-asset journey for any new partner, matching the design we built for the first deal (Supherb).

**Voice:** Nesty's — warm, dugri, "cool older sister." Hebrew, feminine singular (`את`). "Nesty" stays English. Max 1–2 emoji from 🪺🎁😉✨💜🤍. See `CLAUDE.md` + the Obsidian Brand-Voice-Guide.

---

## Inputs to gather first (ask if missing)

| Field | Example (Supherb) | Notes |
|---|---|---|
| **Brand name** | Supherb | Co-brand is always **`<Brand> × Nesty`** (partner named first) |
| **Brand logo** | transparent PNG | Sits on white pills (purple bg) — needs transparent/white-safe bg |
| **Product image** | Pregently bottles `.webp` | The hero visual; clean/neutral bg best |
| **Discount** | 15% | The headline number |
| **Code** | NESTY15 | Shared code, or per-user codes (see Attribution below) |
| **Validity (days)** | 30 | Drives the countdown + "last call" timing |
| **Redeem URL** | https://www.supherb.co.il | The CTA link |
| **Category line** | "ויטמיני הריון" | Brand's product category in Hebrew, for body copy |

Save the brand logo + product image into `marketing/pitches/<brand-slug>/`.

---

## Templates — copy, never rebuild

The Supherb set is the source of truth. Copy and find/replace.

| Asset | Template file |
|---|---|
| In-app **popup + gifts-page card** | `marketing/pitches/supherb/export-gifts-screen.html` |
| **Welcome** gift email | `marketing/pitches/supherb/mockup-2-email.html` |
| **Last-call** (3-day) email | `marketing/pitches/supherb/mockup-email-lastcall.html` |
| **Live in-app** demo component (real screenshots) | `nesty-web/src/components/SupherbGiftDemo.tsx` |

Nesty logos: `nesty-web/public/Nesty_logo.png`, `Circle_logo.webp`.

> ⚠️ **The Supherb template files are themed GREEN** — that was a partner-specific request (purple reads as their competitor). **They are NOT the default.** See "Brand colors" below before reusing them.

---

## Brand colors — default is Nesty **purple**; only override per partner

**Default for every new brand = Nesty purple.** Supherb is the exception (green), because the partner asked. When you copy the Supherb files for a new brand, **revert to purple** unless that partner insists on their own identity.

| Role | Nesty purple (DEFAULT) | Supherb green (example override) |
|---|---|---|
| primary | `#6750a4` / `#6a35b0` | `#35573D` |
| mid / light | `#9b62d4` / `#c4a0e8` | `#4e7a5a` / `#93bd9e` |
| dark | `#3b1f6b` / `#503e85` | `#1f3a26` / `#25402c` |
| tints | `#f3edff` `#eaddff` `#d0bcff` `#faf6ff` | `#e8f1ea` `#dcebe0` `#bcd6c2` `#f4f9f5` |
| accent emoji | 💜 | 🌿 |

**How a partner override was applied (Supherb), reuse only if needed:**
- **In-app HTML** (`export-gifts-screen.html`): an appended scoped `<style>` overrides ONLY the Supherb card + popup classes (`.ribbon .gift-card.supherb .code-chip .copy-btn .cta .excl .refer .modal .hero` …). This keeps the surrounding **Nesty gifts-page chrome purple** — never recolor the page chrome.
- **Emails** (whole email is the promo): `sed` the purple hexes → brand hexes across the file, and swap 💜 → the brand emoji.
- Keep the urgency countdown red/peach (`#b3261e` `#fbe5e1` `#f4acb7`) regardless of brand.

For a new brand with no color demand: copy the Supherb files, then `sed` the green hexes back to the purple column above (or start from a purple copy).

---

## Workflow

### 1. Set up
`mkdir -p marketing/pitches/<brand-slug>/` and drop the brand logo + product image there.

### 2. Find/replace these tokens in each copied template
- `Supherb` → `<Brand>` (keep casing; "Supherb × Nesty" → "<Brand> × Nesty")
- logo `src` → the brand logo path · product `src` → the product image path
- `15%` → the discount · `NESTY15` → the code · `30 יום` → validity · `supherb.co.il` → redeem URL
- "ויטמיני הריון" / category lines → the brand's category
- Greeting name: pull the demo user's first name from Supabase if personalizing (`profiles.first_name`), else generic.

### 3. The 4 assets — what each must contain
Every asset keeps: **co-brand `<Brand> × Nesty`**, **exclusive badge** ("✦ דיל בלעדי לכל משתמשות Nesty"), the **code + copy button**, **redeem CTA**, and the **referral nudge** ("מכירה עוד מישהי בהריון? שלחי לה את Nesty 💜 ותגלו יחד עוד הטבות וקופונים").

- **Popup** (`#popup` on the screen file) — hero = brand logo pill + product image; live countdown.
- **Gifts-page card** — ribbon "🎁 מתנה מיוחדת · <Brand> × Nesty"; product thumb + inline logo; live countdown.
- **Welcome email** — co-brand hero lockup, gift card, 3-step redeem, referral. **No countdown widget** (email clients strip JS — use validity *text* only).
- **Last-call email** — urgency hero ("⏳ נשארו רק 3 ימים"), "תוקף אחרון", a "רוצה להזמין עוד?" stock-up section, "למימוש לפני שנגמר" CTA. Resend ~`validity − 3` days after launch.

### 4. Countdown rule (important)
- **In-app** (popup + card): a **real ticking** JS countdown is fine. **Display order days → hours → minutes (days first, set the row `dir="ltr"`)**, and **start at 29 : 23 : 59**, not a round 30 : 00 : 00 (a round number looks fake/"lame"). Seed the timer end at exactly `now + validityDays*86400000` (no buffer) so it opens at 29:23:59 and ticks down.
- **Email**: NO fake ticking widget. Convey urgency with *text* ("נשארו 3 ימים"). A true live email countdown needs a countdown-**GIF** service (Sendtric/NiftyImages) — only wire that for the real send.
- **Always include a one-line "why we partnered" rationale** in the popup, card, and welcome email — e.g. "כל אמא בהריון צריכה ויטמינים — אז התחברנו ל-<Brand>, הטובים ביותר 💜" (adapt the category).

### 5. Render to PNG (Chrome headless)
```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
  --virtual-time-budget=2500 --window-size=1056,1020 \
  --screenshot="out.png" "file://$(pwd)/export-gifts-screen.html"        # add #popup for the popup
```
Emails: render at `--window-size=620,<tall>`.

### 6. Real in-app screenshots (optional, most authentic)
Adapt `SupherbGiftDemo.tsx` for the brand, gate it behind a `?<brand>=1` URL param in `Gifts.tsx` (see the `// DEMO` blocks), run `npm run dev`, open `localhost:5173/gifts?<brand>=1` in the user's logged-in Chrome (extension), screenshot. **This is demo code — never commit it.**

### 7. Deliver
Copy the final PNGs (numbered in journey order: `1-in-app-popup`, `2-in-app-gift-card`, `3-email-welcome`, `4-email-last-call`) into a Desktop folder `~/Desktop/Nesty-<Brand>-for-contact/` for the user to send the partner.

---

## Backend reality (flag every time)
These are **display assets**. To actually ship to users, Nesty needs (none of this exists yet):
- A `partner_offers` table (+ `user_offers` for seen/redeemed) — there's no Nesty-originated gift concept; `purchases` is person-to-person only.
- **No push infra** (no service worker / web-push / FCM) → "push" = the in-app popup + email, not a phone push.
- Email send = existing **Resend** `send-email` edge function (add a `partner_gift` type). Reaches only **marketing-consented** users; the **in-app card reaches 100%**.
- **Attribution:** a shared code can't measure per-user redemptions. For real metrics use per-user codes (if the partner accepts a list) or a tracked redeem link + partner-reported redemptions. Agree this with the partner early.
