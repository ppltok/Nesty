# Daily founder-WhatsApp outreach batch — spec

Canonical spec for the **daily 18:00 outreach batch**. Companion to `users-board-sync.md`
(which creates/updates the board) and to the Obsidian vault's
`Memory/Campaigns/Customer-Outreach-Playbook.md` (voice) and `Memory/Campaigns/Active-Perks.md`
(the `{{offer}}` snippet).

**Why this exists:** there is no outbound WhatsApp API. Tom sends manually, and forgets.
This job picks the next batch every evening, refreshes each message against live data,
and emails him a ranked click-to-send list.

---

## Targets

- **Board:** `5100172792` (Nesty – Users & Feedback) · **Subitem board:** `5100173839`
- **Supabase:** `wopsrjfdaovlyibivijl`
- **Email to:** tom@ppltok.com
- **Run time:** weekdays 18:00 Israel time
- **Batch size:** 9 (target range 8–10)

## Eligibility (per run)

Pick subtasks where **all** hold:

1. Subtask name = `וואטסאפ - הודעת פתיחה`, status = `לא נשלח`.
   Any other status (`Done` / `Stuck` / anything Tom has set) is **never touched**.
2. Parent item's live tier ∈ {champion, super, active}.
   *(Started/User tiers are out of scope for now — revisit once the top 3 are cleared.)*
3. Parent item's phone column is non-empty.

Sort: **champion → super → active**, then gifts received DESC, then items DESC,
then signup date ASC (oldest first). Take the top 9.

## Per-selected user, each run

1. Pull live engagement from Supabase (tier, item count, gifts received, signup date,
   due date, first name). **Recompute the tier** — do not trust the board's stale value.
   If the live tier differs from the board group, update the Tier column and
   `move_item_to_group`.
2. Rebuild the message from the templates below.
3. Write to the subtask: `long_text_mm57qvvc` = message, `date0` = today,
   `link_mm58wa76` = `{"url": "<wa-web-url>", "text": "פתח וואטסאפ"}`.
   Leave `status` alone (stays `לא נשלח` until Tom marks it).
4. WhatsApp Web URL: `https://web.whatsapp.com/send?phone=<intl>&text=<url-encoded message>`
   where `<intl>` = digits only, Israeli `05…` → `9725…` (drop leading 0, prepend 972);
   a value already starting `972` is kept as-is.

## Email (18:00)

Subject: `Nesty — 9 הודעות וואטסאפ להיום (<date>)`

HTML body, RTL, one card per user in send order:

- Rank, name, tier badge, `N פריטים · M מתנות · הצטרפה <date>`, variant letter
- A big **📲 שלח בוואטסאפ** button linking to the WhatsApp Web URL
- The message text in a monospace/quoted block (so Tom can copy manually if needed)
- A link to the parent Monday item

Footer: how many remain in the queue after today, and the projected clear date.

---

## Message templates

**Structure:** 4–5 short lines, no blank lines between them, no offer block while
`Active-Perks.md` has no live perk. Feminine singular (`את`). Hyphens, never em dashes.
Emoji only from 💜 🪺 🙏🏽 ☺️.

**Anti-spam rotation.** WhatsApp flags identical bulk text. Rotate the variant by
position in the batch: `variant = index % 3` → A, B, C, A, B, C… so **no two consecutive
messages share wording or structure**. Never send the same variant more than twice in a row.

### Line 1 — greeting (all variants)

`היי {first_name} 💜`

### Line 2 — intro (varies)

| Variant | Text |
|---|---|
| A | `נעים להכיר, אני תם - הפאונדר של Nesty.` |
| B | `נעים להכיר, אני תם מהצוות של Nesty.` |
| C | `אני תם, הקמתי את Nesty.` |

### Line 3 — observation

**If due date is within the next 35 days:**

| A | `ראיתי שהתאריך המשוער כבר מתקרב, אז קודם כל המון בהצלחה ושיעבור בבריאות ובקלות 🙏🏽` |
| B | `ראיתי שהתאריך המשוער ממש מעבר לפינה - שיהיה בהצלחה ושיעבור בקלות 🙏🏽` |
| C | `התאריך המשוער שלך כבר קרוב - המון בהצלחה ושיעבור בבריאות 🙏🏽` |

**Else if due date passed within the last 100 days:**

| A | `ראיתי שהתאריך המשוער שלך כבר מאחורייך - מקווה שהכול עבר בשלום ומזל טוב! 💜` |
| B | `ראיתי שהתאריך המשוער כבר עבר - מזל טוב, מקווה שהכול עבר בשלום! 💜` |
| C | `התאריך המשוער שלך כבר מאחורייך - מזל טוב מכל הלב! 💜` |

Both due-date cases are followed by a **line 4**: `ואיזה כיף לראות ש{achievement} 🪺`

**Else (signup recency)** — line 3 is a single line combining lead + recency + achievement:
`{lead}{recency} {join}{achievement} 🪺`

- lead: A/B = `אני רואה ש` · C = `שמתי לב ש`
- join: `וכבר ` normally; plain `ו` when variant is C **or** the recency phrase already
  contains `כבר` (avoids "וכבר … כבר")

| days since signup | A | B | C |
|---|---|---|---|
| ≤7 | `הצטרפת אלינו ממש השבוע` | `הצטרפת אלינו השבוע` | `הצטרפת אלינו ממש עכשיו` |
| ≤14 | `הצטרפת אלינו בשבוע שעבר` | `הצטרפת אלינו לפני שבוע` | `הצטרפת אלינו בשבוע האחרון` |
| ≤35 | `הצטרפת אלינו לפני כמה שבועות` | `הצטרפת אלינו לפני כמה שבועות טובים` | `את איתנו כבר כמה שבועות` |
| ≤90 | `את איתנו כבר מעל חודש` | `את איתנו כבר חודש-חודשיים` | `את איתנו כבר יותר מחודש` |
| older | `את כבר איתנו כמה חודשים` | `את איתנו כבר כמה חודשים טובים` | `את איתנו כבר תקופה יפה` |

### Achievement clause (by live tier)

| tier | A | B | C |
|---|---|---|---|
| champion | `השקעת ברשימה וקיבלת מתנות ראשונות` | `בנית רשימה יפה וכבר הגיעו אלייך מתנות ראשונות` | `קיבלת את המתנות הראשונות מהרשימה` |
| super | `בנית רשימה יפה עם המון מוצרים` | `מילאת את הרשימה בהמון מוצרים` | `הרשימה שלך כבר מלאה במוצרים` |
| active | `התחלת להוסיף מוצרים לרשימה` | `הוספת כמה מוצרים לרשימה` | `הרשימה שלך כבר בתנועה` |
| started | `הוספת מוצר ראשון לרשימה` | `הוספת את המוצר הראשון לרשימה` | `יש כבר מוצר ראשון ברשימה` |

### Final line — the ask (by live tier)

**champion**

| A | `ממש חשוב לי לשמוע ממך על החוויה שלך עם Nesty - מה אהבת יותר או פחות, ואם יש משהו שחסר לך שנוכל לשפר ☺️` |
| B | `יהיה לי ממש שווה לשמוע איך היה לך עם Nesty עד עכשיו - מה עבד, מה פחות, ומה היית משנה ☺️` |
| C | `בא לי מאוד לשמוע ממך איך החוויה שלך עם Nesty - כל מילה טובה או ביקורת עוזרת לי ☺️` |

**super**

| A | `ממש חשוב לי לשמוע ממך על החוויה שלך עם Nesty, ואם עוד לא שיתפת את הרשימה עם המשפחה והחברים - זה בדיוק מה שמתחיל להביא מתנות ☺️` |
| B | `אשמח לשמוע איך היה לך עם Nesty עד עכשיו. ואם עוד לא שלחת את הרשימה למשפחה ולחברים - זה השלב שממנו מתחילות להגיע המתנות ☺️` |
| C | `בא לי לשמוע ממך מה עבד ומה פחות. וטיפ קטן - ברגע ששולחים את הרשימה למשפחה מתחילות להגיע המתנות ☺️` |

**active**

| A | `ממש חשוב לי לשמוע איך ההתחלה שלך עם Nesty, ואם בא לך עזרה בבניית הרשימה - אני כאן בשבילך ☺️` |
| B | `אשמח לשמוע ממך על החוויה שלך עד עכשיו, ואם אני יכול לעזור בכל שלב אני פה ☺️` |
| C | `יהיה לי כיף לשמוע איך ההתחלה שלך, ואם יש שאלה או משהו שתקוע - כתבי לי ☺️` |

**started**

| A | `אשמח לשמוע איך ההתחלה שלך עם Nesty, ואם בא לך עזרה בבניית הרשימה או שיש שאלה כלשהי - אני כאן בשבילך ☺️` |
| B | `אשמח לשמוע איך היה לך עד עכשיו, ואם אני יכול לעזור בבניית הרשימה אני פה ☺️` |
| C | `בא לי לשמוע איך ההתחלה שלך, ואם משהו לא ברור - כתבי לי ואעזור ☺️` |

### Offer block

Read `Memory/Campaigns/Active-Perks.md`. If a perk is live **today**, append a blank line
and its `{{offer}}` snippet. **As of 1.8.2026 no perk is live** (SupHerb expired 31.7.2026,
no successor) — so the message ends after the ask.

---

## Notes

- The subitem status column's "sent" label is **`Done`**, not `נשלח` as the older spec
  assumed. Treat `Done` and `Stuck` as terminal.
- Backlog as of 2026-08-25: 74 eligible across the top 3 tiers → ~9 working days to clear
  at 9/day. A further ~98 unsent subtasks sit in Started/User tiers, out of scope for now.
- Two users were sitting in the wrong group (גל מוסאק, מור לוי — both had received a gift
  but were still Super user). The daily job now re-checks tier on every run, so this
  self-corrects.
