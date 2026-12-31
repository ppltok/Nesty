---
name: new-company-offer
description: Onboard a NEW brand for a Nesty partnership — research the company, build a print-ready one-page Hebrew partnership pitch (HTML + 1-page-A4 PDF) on Nesty's rich design template, and draft warm Hebrew cold-outreach emails. Use when the user says "make a one-pager / pitch / partnership doc for <brand>", "let's pitch <brand>", "onboard <brand>", "draft outreach for <brand>", or gives a company name + site to approach. NOT for a brand that already signed (use gift-from-nesty for the post-signature user-journey assets).
license: MIT
---

# New company offer — bizdev one-pager + outreach

Produces the two things needed to approach a new partner brand: a **one-page partnership pitch** (the "bizdev one-pager") and **cold outreach emails**. Matches what we built for Nino & Baby Star.

**Voice:** Nesty's — warm, dugri, "cool older sister." Hebrew, feminine singular (`את`) when addressing the parent audience; warm-but-professional for the B2B email body. "Nesty" stays English. Avoid forbidden words (מבצע/הנחה/חובה/דחוף, aggressive CTAs). See `CLAUDE.md` + Obsidian Brand-Voice-Guide.

---

## The one-pager

**Canonical template (rich design — colored SVG icons, hero photo arch, stat blocks, dual flows, gradient offer box):**
`marketing/Nesty_Supherb_Partnership_v5_canonical.html`

> There's also a `nesty-pitch-creator` agent that automates most of this — you may delegate to it, but **always point it at the v5_canonical template** (its built-in path is stale) and have it write to `marketing/pitches/<brand>/`, not the Desktop.

### Steps
1. **Research** (WebSearch/WebFetch): category, Israeli market presence, flagship product, price tier, voice. If no Hebrew presence, ask whether to pitch in English.
2. **Assets** → `marketing/pitches/<brand-slug>/`: brand logo (transparent) + a hero **product** photo that shows the *core collab value* (not a random SKU). Remove white backgrounds when needed:
   - `magick in.jpg -alpha set -fuzz 5% -fill none -draw "alpha 0,0 floodfill" -draw "alpha W,0 floodfill" -draw "alpha 0,H floodfill" -draw "alpha W,H floodfill" -trim +repage out.png`
   - Low fuzz (~5%) for cream/light products; corner floodfill preserves the product. Preview over the arch color before using.
3. **Live metrics** (Supabase `execute_sql`, project `wopsrjfdaovlyibivijl`): users, registries, items, GMV, MoM growth. Baseline is the truth.
4. **Ask the user (one batched AskUserQuestion):** commission rate (pre-fill the recommendation from the **Commission rate guide** below) · pilot duration · number boost for display (real / +20/30/50%; recommend +30% for cold pitches — never boost the MoM ratio) · lead outreach angle (tailored to category).
5. **Build** by find/replace on the canonical: brand name, `<em>category</em>` accent in the h1, logo + product images (absolute `file://` paths), the 4-step flow copy, the "why partner" bullets, "what they get" sidebar, commission %, pilot duration, stats (apply boost to the 3 absolute numbers only), footer.
   - **Privacy:** do NOT expose internal proof numbers a prospect shouldn't see (e.g. drop "97 רכישות ב-30 יום" unless the user wants it).
   - Contact is always **Hello@Nestyil.com**.
6. **Render PDF → verify exactly 1 A4** (`pdfinfo` says Pages: 1) and **look at the rendered PNG** (no clipping, logo/hero not broken):
```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --no-pdf-header-footer --print-to-pdf-no-header --print-to-pdf="<brand>.pdf" \
  --no-sandbox --virtual-time-budget=10000 "file://$(pwd)/<brand>-pitch.html"
```

---

## Commission rate guide (suggested opening %)

Commission is driven by **product margin**, then adjusted for **brand type / size**. Open **2–3 points above your floor** to leave negotiation room. This mirrors the values on the **Monday "פניות למותגים" board** (column "עמלה מוצעת %").

**Base by category (margin-driven):**
| Category | Open % |
|---|---|
| מארזי לידה / מותאם אישית (gift boxes, made-to-order) | **15–18%** |
| טיפוח / קוסמטיקה (skincare, care) | 13–16% |
| תוספים / ויטמינים (supplements) | 12–15% |
| ביגוד וטקסטיל (apparel, textile) | 12–14% |
| צעצועים (toys) | 10–12% |
| משאבות והנקה (pumps + feeding) | 9–12% (accessories high, pumps low) |
| ציוד לתינוקות — כללי (general gear) | 9–11% |
| מנשאים (carriers) | 8–10% |
| עגלות / סלקלים / ציוד יקר (strollers, high-ticket) | **5–8%** (thin margins) |

**Adjustments:**
- **Multi-brand retailer / store** (not a single-product brand) → **−2–3%** (thin retail margins, and they see a "recommended product" as competition). Often better on a **CPA / flat fee** or the **"be the store" / gift-card** angle than a %.
- **Small / independent brand** → +2% (higher margins, hungry for exposure).
- **Large / international (importer-led)** → −2% (negotiating power, slower decisions).
- **Premium / exclusive positioning** → +2%.

**Notes:** Supherb (large, supplements) signed on a **discount-perk model** (extra 15% to users, attribution-tracked), *not* a pure sales %. When a brand is a retailer or wants a discount-for-users play instead of affiliate %, price that separately — the % above is for the affiliate/recommended-product model.

---

## Cold outreach emails

Draft in chat for review first. ~110 words, warm-but-professional Hebrew. Structure: 1-line who-we-are → why *them* specifically (their category × Nesty's moment) → an LTV/value hook → soft **15-minute** ask → sign-off.

- From: **תום ארגוב · Nesty · Hello@Nestyil.com · nestyil.com**
- 3 subject-line options (≤6 words each), Hebrew.
- Mention the attached one-pager.
- Offer to find the right partnerships/marketing contact name to replace `[שם]`.

---

## Output
Everything in `marketing/pitches/<brand-slug>/`: `<brand>-pitch.html` + `<brand>-pitch.pdf` + logo/hero assets. Deliver a summary with: file paths, one-line visual confirmation, the 3 outreach angles, 3 Hebrew subject lines, recommended commission + pilot with rationale, and caveats (placeholders, anything unverified).

When the brand later **signs**, switch to the **gift-from-nesty** skill for the user-journey assets.
