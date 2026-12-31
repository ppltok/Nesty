# Template — Behind-the-Scenes Build

> The technical / craft side of Nesty, told through a story. The most "tech-LinkedIn-friendly" archetype — devs and PMs eat this up.

---

## When to use

- A technical decision you can talk about (JSON-LD over DOM scraping, the price agent's daily cron, the bilingual RTL UX).
- A bug or a near-miss that taught you something.
- A craft choice (color, typography, copy) that shows the seriousness behind a "small" decision.
- A failed experiment — Israeli LinkedIn loves "this didn't work and here's why."

## What this archetype rewards

- **Specificity** — name the technology, the file, the actual number.
- **The choice you almost made**, and why you didn't.
- **A practical takeaway** the reader can use, even if they're not in baby tech.

---

## Fillable structure

```
[HOOK — 1–2 lines]
{A line that frames a counterintuitive choice or a real moment of pain.}

[THE PROBLEM — 3–5 lines]
{What was actually broken or unclear.}
{Why the obvious answer was wrong.}

[THE CHOICE — 3–6 lines]
{What you tried first.}
{What you ended up doing instead.}
{Concrete details — file names, library, approach.}

[THE LESSON — 1–3 lines]
{One sentence the reader can save.}

[CTA — 1 line]
{Soft: "אם מישהו פתר את זה אחרת — אשמח ללמוד" or "מי שמתעניין בקוד — כתוב לי".}

[CLOSE]
🪺 nestyil.com

[HASHTAGS — 3–5]
```

---

## Hebrew example — JSON-LD over DOM scraping

```
ההחלטה הכי חשובה שעשיתי ב-Nesty היא להפסיק לעשות DOM scraping.

הגרסה הראשונה של ההרחבה שלנו לכרום ניסתה "לקרוא את הדף" — לחפש מחירים, תמונות, כפתורים, לפי סלקטורים שיצרתי לכל אתר בנפרד. 122KB של קוד מעורפל. נשבר על כל שינוי קטן באתרי החנויות.

ואז גיליתי שכל אתר רציני באינטרנט (כן, גם שילב, גם אמזון, גם רוב השופיפיי) פולט JSON-LD מובנה — schema.org/Product או ProductGroup, עם המחיר המדויק והתמונה הראשית, מתחת ל-`<script type="application/ld+json">`.

אז זרקתי את כל ה-DOM scraping. עברתי ל-150 שורות שמוציאות JSON-LD. הדיוק עלה מ-~70% ל-95%+. גודל ההרחבה ירד מ-122KB ל-41KB. ובאותה החלטה, גם נפטרתי מהצורך לתחזק לוגיקה ייחודית לכל חנות.

הלקח: לפני שאתם בונים מנגנון פיצוח עצמכם — תבדקו אם הדף לא כבר אומר לכם בדיוק את מה שאתם רוצים, בקוד מובנה.

מי שמתעניין בקוד — שלחו לי הודעה, שמח לחלוק 💜

🪺 nestyil.com

#StartupNation #BuildInPublic #ChromeExtension #JSONLD #IsraeliTech
```

---

## Anti-pattern — what NOT to do

```
We chose JSON-LD over DOM scraping because it's more scalable, performant, and aligned with industry best practices.

Key benefits:
- Higher accuracy
- Better DX
- Easier maintenance

Lessons learned: always go with structured data when available! ✨
```

Why this fails:
- Bullet-list with no story = white noise.
- "Scalable" / "performant" / "industry best practices" = empty corporate adjectives.
- No first person, no specific moment, no actual numbers.
- The lesson is generic and unmemorable.
