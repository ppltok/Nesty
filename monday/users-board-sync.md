# Monday "Nesty – Users & Feedback" board — daily sync spec

Canonical spec for the Monday board that mirrors the internal user dashboard.
One item = one Nesty user. Grouped by tier. Synced daily (forward-only) from
Supabase. Tier + behavioral-flag logic mirrors `nesty-dashboard/sql/017_user_tier_funnel.sql`.

## Targets

- **Workspace:** Nesty (`5487818`)
- **Board:** `5100172792` — https://ppltok-company.monday.com/boards/5100172792
- **Supabase project:** `wopsrjfdaovlyibivijl`
- **Test emails excluded:** tom@ppltok.com, ortalgoldi@gmail.com, kehalim.michael@gmail.com, michael.kehalim@gmail.com

## Tier → group map

| tier | group_id |
|------|----------|
| champion | group_mm56ev8p |
| super    | group_mm56q05v |
| active   | group_mm56t9ws |
| started  | group_mm56k576 |
| user     | group_mm56ge2f |

## Field → column_id map

| field | column_id | type | value format |
|-------|-----------|------|--------------|
| name (item) | *(item name)* | name | trim(first_name + ' ' + last_name), else email local-part |
| email | email_mm56v6t4 | email | `{"email":"x","text":"x"}` |
| phone | phone_mm56jxex | phone | `"0546806000"` — strip all non-digits except a leading `+`; dashes/spaces are rejected by Monday |
| WhatsApp opt-in (phone messaging consent) | boolean_mm56zqqd | checkbox | `{"checked":"true"}` |
| Test account | boolean_mm56ybra | checkbox | set `{"checked":"true"}` for internal/test emails (e.g. hello@nestyil.com); leave for real users |
| signup date | date_mm56986w | date | `{"date":"YYYY-MM-DD"}` |
| marketing_emails | boolean_mm56j8ch | checkbox | `{"checked":"true"}` |
| email_notifications | boolean_mm5619ft | checkbox | `{"checked":"true"}` |
| due date | date_mm5696wf | date | `{"date":"YYYY-MM-DD"}` |
| week of pregnancy | numeric_mm56ad5w | numbers | `"26"` |
| past due date | boolean_mm56kb8z | checkbox | `{"checked":"true"}` |
| first-time parent | boolean_mm56bhmm | checkbox | `{"checked":"true"}` |
| feeling | color_mm56w76c | status | `{"label":"excited"}` |
| **Tier** | color_mm566gts | status | `{"label":"Started"}` (User/Started/Active/Super user/Champion) |
| onboarding done | boolean_mm56g9m9 | checkbox | `{"checked":"true"}` |
| # items added | numeric_mm56h6m0 | numbers | `"1"` |
| days to 1st item | numeric_mm56hyrs | numbers | `"0"` |
| # gifts received | numeric_mm565kn9 | numbers | `"0"` |
| registry value ₪ | numeric_mm56b93r | numbers | `"4290"` |
| added via extension | boolean_mm56k5nc | checkbox | `{"checked":"true"}` |
| shared registry (sharer) | boolean_mm56jzvh | checkbox | `{"checked":"true"}` |
| network reached | boolean_mm56nd5h | checkbox | `{"checked":"true"}` |
| self-fulfiller | boolean_mm56b2yz | checkbox | `{"checked":"true"}` |
| has co-parent | boolean_mm56z1sa | checkbox | `{"checked":"true"}` |
| price alert sent | boolean_mm56gy4k | checkbox | `{"checked":"true"}` |
| registry link | link_mm56y6qx | link | `{"url":"https://nestyil.com/registry/{slug}","text":"Open registry"}` |
| last activity | date_mm56wmzz | date | `{"date":"YYYY-MM-DD"}` |
| registry views | numeric_mm56g0ta | numbers | *(pending source — leave blank)* |
| interaction status | color_mm56frxw | status | default `Not contacted` (do NOT overwrite on update) |
| last contacted | date_mm56qgfn | date | *(human-managed, do not touch)* |
| feedback notes | long_text_mm56dc4f | long_text | *(human-managed, do not touch)* |
| owner | multiple_person_mm568nza | people | *(human-managed, do not touch)* |
| **user_id (key)** | text_mm56rdey | text | Supabase profiles.id — upsert key |

## Delta query (run daily, 2-day lookback for overlap safety)

```sql
WITH changed AS (
  SELECT p.id AS user_id FROM profiles p
  WHERE p.created_at >= NOW() - INTERVAL '2 days' OR p.updated_at >= NOW() - INTERVAL '2 days'
  UNION
  SELECT r.owner_id FROM registries r JOIN items i ON i.registry_id=r.id
  WHERE i.created_at >= NOW() - INTERVAL '2 days'
  UNION
  SELECT r.owner_id FROM registries r JOIN items i ON i.registry_id=r.id JOIN purchases pu ON pu.item_id=i.id
  WHERE pu.created_at >= NOW() - INTERVAL '2 days' OR pu.confirmed_at >= NOW() - INTERVAL '2 days'
),
item_agg AS (
  SELECT r.owner_id AS user_id, COUNT(i.id) AS item_count,
    COALESCE(SUM(i.quantity_received),0) AS received_count,
    COALESCE(SUM(i.price*i.quantity),0) AS registry_value,
    MIN(i.created_at) AS first_item_at, MAX(i.created_at) AS last_item_at,
    COUNT(*) FILTER (WHERE i.original_url IS NOT NULL AND i.store_name <> 'ידני') AS ext_items,  -- "via extension" = has product URL + real store (added_via is unreliable / never set to 'extension')
    BOOL_OR(i.enable_chip_in) AS any_chip_in, BOOL_OR(i.price_alert_sent) AS any_alert
  FROM registries r JOIN items i ON i.registry_id=r.id GROUP BY r.owner_id
)
SELECT
  p.id::text AS user_id,
  COALESCE(NULLIF(TRIM(CONCAT_WS(' ', NULLIF(p.first_name,''), NULLIF(p.last_name,''))),''), split_part(p.email,'@',1)) AS name,
  p.email, p.preferred_language AS language,
  p.created_at::date AS signup_date,
  p.marketing_emails, p.email_notifications,
  p.due_date,
  CASE WHEN p.due_date IS NULL THEN NULL ELSE 40 - FLOOR((p.due_date - CURRENT_DATE)/7.0) END AS preg_week,
  (p.due_date IS NOT NULL AND p.due_date < CURRENT_DATE) AS past_due,
  p.is_first_time_parent AS first_time_parent,
  p.feeling, p.onboarding_completed AS onboarding_done,
  r.slug AS registry_slug,
  regexp_replace(COALESCE(p.phone_number, r.address_phone, ''), '[^0-9+]', '', 'g') AS phone,
  COALESCE(p.whatsapp_opt_in,false) AS whatsapp_opt_in,
  (LOWER(p.email) IN ('hello@nestyil.com')) AS test_account,
  (r.partner_id IS NOT NULL) AS has_coparent,
  (p.registry_shared_at IS NOT NULL OR LOWER(COALESCE(p.utm_source,'')) IN ('share','share_link','whatsapp_share')) AS sharer,
  COALESCE(ia.item_count,0) AS items,
  COALESCE(ia.received_count,0) AS gifts_received,
  COALESCE(ia.registry_value,0) AS reg_value,
  CASE WHEN ia.first_item_at IS NULL THEN NULL
       ELSE ROUND(EXTRACT(EPOCH FROM (ia.first_item_at - p.created_at))/86400.0,1) END AS days_to_first_item,
  (COALESCE(ia.ext_items,0)>0) AS via_extension,
  COALESCE(ia.any_chip_in,false) AS chip_in,
  COALESCE(ia.any_alert,false) AS price_alert_sent,
  ia.last_item_at::date AS last_activity,
  EXISTS (SELECT 1 FROM registries r2 JOIN items i2 ON i2.registry_id=r2.id JOIN purchases pu ON pu.item_id=i2.id
    LEFT JOIN profiles pt ON pt.id=r2.partner_id
    WHERE r2.owner_id=p.id AND pu.status='confirmed'
      AND LOWER(pu.buyer_email)<>LOWER(p.email)
      AND (pt.email IS NULL OR LOWER(pu.buyer_email)<>LOWER(pt.email))) AS network_reached,
  EXISTS (SELECT 1 FROM registries r2 JOIN items i2 ON i2.registry_id=r2.id JOIN purchases pu ON pu.item_id=i2.id
    LEFT JOIN profiles pt ON pt.id=r2.partner_id
    WHERE r2.owner_id=p.id AND pu.status='confirmed'
      AND (LOWER(pu.buyer_email)=LOWER(p.email) OR (pt.email IS NOT NULL AND LOWER(pu.buyer_email)=LOWER(pt.email)))) AS self_fulfiller,
  CASE WHEN COALESCE(ia.received_count,0)>=1 THEN 'champion'
       WHEN COALESCE(ia.item_count,0)>=5 THEN 'super'
       WHEN COALESCE(ia.item_count,0)>=2 THEN 'active'
       WHEN COALESCE(ia.item_count,0)>=1 THEN 'started'
       ELSE 'user' END AS tier
FROM changed c
JOIN profiles p ON p.id=c.user_id
LEFT JOIN registries r ON r.owner_id=p.id
LEFT JOIN item_agg ia ON ia.user_id=p.id
WHERE p.email NOT IN ('tom@ppltok.com','ortalgoldi@gmail.com','kehalim.michael@gmail.com','michael.kehalim@gmail.com');
```

## Upsert procedure (per returned row)

1. Look up existing board item by `user_id` (text_mm56rdey). Query:
   `items_page_by_column_values(board_id:5100172792, columns:[{column_id:"text_mm56rdey", column_values:["<user_id>"]}])`.
2. Build columnValues from the field map above. **Never write** interaction status,
   last contacted, feedback notes, owner (human-managed). On update, do not reset
   interaction status.
3. If found → `change_multiple_column_values` on that item; if the tier changed,
   also `move_item_to_group` into the new tier group.
4. If not found → `create_item` in the tier's group with the columnValues + set user_id.
5. Skip rows where `tier='user'` **and** the user already exists — no-op churn. (Optional.)

Map tier label to Monday status label: user→"User", started→"Started",
active→"Active", super→"Super user", champion→"Champion".

## Notes / open items

- **Registry views** (numeric_mm56g0ta): decided to pull from **GA4**. IDs provided:
  GTM container `GTM-WXJB2P8W`, GA/GTM account `211421364`. Still blocked on: the GA4
  **property ID** (numeric, used as `properties/NNNNNNNNN` in the Data API) and confirming
  `registry_id` is a registered GA4 custom dimension — otherwise only aggregate totals are
  retrievable, not per-user counts. No native GA4 MCP connector exists; needs a Data API
  service account or Supermetrics. Column left blank until resolved.
- **Coupons**: no coupon system exists in the product — not tracked anywhere.
- Removed columns: Language (all users are `he`) and Chip-in (not a live feature).
- Champions backfilled on 2026-07-12 (33 users). All other tiers start empty and fill via
  the daily sync. To backfill another tier, run the champions query swapping the
  `received_count >= 1` filter for the target tier's rule.
- Language is always `he`; don't re-add a language column.

## Outreach subtask (founder WhatsApp opener)

Each run also builds a personal founder-WhatsApp opener as a **subtask** under the
user's item, so Tom can send it manually. Canonical message logic lives in the
Obsidian vault — `Memory/Campaigns/Customer-Outreach-Playbook.md` (templates, opener
rules, voice) and `Memory/Campaigns/Active-Perks.md` (the live `{{offer}}` snippet).
Read both at run time **if the vault is mounted**; the essentials are inlined below so
a run without vault access still works.

**Subitem board:** `5100173839`. Columns:

| field | column_id | type | value |
|-------|-----------|------|-------|
| subtask name | *(item name)* | — | `וואטסאפ - הודעת פתיחה` |
| status | status | status | `{"label":"לא נשלח"}` — human-managed once sent; **never overwrite** a subtask already `נשלח` |
| send date | date0 | date | `{"date":"YYYY-MM-DD"}` = the run date |
| message | long_text_mm57qvvc | long_text | the built message (below) |
| WhatsApp Web link | link_mm58wa76 | link | `{"url":"<wa-web-url>","text":"פתח וואטסאפ"}` — one-click pre-filled chat (below) |

**WhatsApp Web link (`link_mm58wa76`).** So Tom sends without copy-paste: build a
pre-filled WhatsApp Web URL and set it as the link column on the same subtask. Format:
`https://web.whatsapp.com/send?phone=<intl>&text=<url-encoded message>`, where `<intl>`
is the phone as digits only, international, no `+` (Israeli `05…` → `9725…`, drop the
leading 0 and prepend `972`; a value already starting `972` is kept as-is) and `<text>`
is the exact block-4 message, URL-encoded (spaces `%20`, newlines `%0A`, Hebrew/emoji
percent-encoded). Set only when phone is present; leave blank otherwise.

**Who gets one (per run):** only rows where `phone` is non-empty **and** the parent
item has no existing outreach subtask. Idempotent — never create a second subtask, and
never touch one already marked `נשלח`. Phoneless users get nothing (there is no outbound
WhatsApp API; Tom sends manually).

**Message = 4 blocks.** Voice: feminine singular (`את`), hyphens not em-dashes,
approved emoji only (💜 🪺 🙏🏽 ☺️). `{first_name}` = first token of the name.

1. **Fixed intro:**
   `היי {first_name} 💜`
   `נעים להכיר, אני תם - הפאונדר של Nesty.`
2. **Opener** (priority order, from the parent's due_date / signup_date):
   - due within ~5 weeks (future) → `ראיתי שהתאריך המשוער כבר מתקרב, אז קודם כל המון בהצלחה ושיעבור בבריאות ובקלות 🙏🏽`
   - due already passed → `ראיתי שהתאריך המשוער שלך כבר מאחורייך - מקווה שהכול עבר בשלום ומזל טוב! 💜`
   - else by signup recency, prefixed `אני רואה ש`: ≤7d `הצטרפת אלינו ממש השבוע` · ≤14d `הצטרפת אלינו בשבוע שעבר` · ≤35d `הצטרפת אלינו לפני כמה שבועות` · ≤90d `את איתנו כבר מעל חודש` · older `את כבר איתנו כמה חודשים`
3. **Achievement clause + ask** (by tier). Join the achievement to the opener with
   `וכבר…` after a signup opener, or `ואיזה כיף ש…` after a due-based opener; end the
   clause with 🪺. **User** tier has no achievement clause (opener stands alone).
   - champion → clause `השקעת ברשימה וקיבלת מתנות ראשונות` · ask: `ממש חשוב לי לשמוע ממך על החוויה שלך עד עכשיו עם Nesty - מה אהבת יותר או פחות, ואם יש פיצ׳רים שחסרים לך שנוכל לשפר או לבנות עבורך.`
   - super → clause `בנית רשימה יפה עם המון מוצרים` · same ask **plus** share nudge `ואם עוד לא שיתפת את הרשימה עם המשפחה והחברים - זה בדיוק מה שמתחיל להביא מתנות :)`
   - active → clause `התחלת להוסיף מוצרים לרשימה` · same ask + share nudge (as super)
   - started → clause `הוספת מוצר ראשון לרשימה` · ask (no share nudge): `אשמח לשמוע איך ההתחלה שלך עם Nesty, ואם בא לך עזרה בבניית הרשימה או שיש שאלה כלשהי - אני ממש כאן בשבילך.`
   - user → no clause · ask: `אני פה לרשותך אם בא לך עזרה בהקמת הרשימה או בכל דבר אחר. ובא לי גם לשאול - איך הייתה ההתחלה שלך עם Nesty? יש משהו שבלבל או שחסר לך?`
4. **Offer block** — the live perk from `Active-Perks.md`. Current perk is **SupHerb,
   valid until 31.7.2026**:
   `דבר אחד אחרון כדי שלא תפספסי - מחכה לך מאיתנו מתנה באיזור המתנות באתר: 15% הנחה על כל האתר של Supherb, כולל כפל מבצעים! ההטבה עד סוף החודש ☺️`
   On/after **1.8.2026** this snippet is invalid — re-read `Active-Perks.md` for the live
   snippet; if no perk is live, **omit block 4 entirely** (message ends after the ask).

Blocks are separated by a blank line. The parent item's registry link lets Tom review
the registry before sending.
