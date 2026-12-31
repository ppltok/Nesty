// Local preview generator for the weekly pregnancy email.
// Mirrors the template in supabase/functions/send-weekly-emails/index.ts
// but swaps the 80px fruit emoji for an <img> from /email-assets/baby-size/week-N.png.
//
// Run: node scripts/generate-email-preview.mjs
// Then: npm run dev  → http://localhost:5173/email-previews/week-12.html
//
// Once approved, port the <img> swap into the Supabase function template.

import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = resolve(__dirname, '../public/email-previews')
// Local path served by Vite dev server. For production we'll switch to https://nestyil.com/email-assets/...
const ASSETS_BASE = '/email-assets'
const WEEK_BANNER_URL = `${ASSETS_BASE}/week-banner.png`
const WEEKLY_IMAGE_BASE = `${ASSETS_BASE}/weekly`

const WEEKLY_DATA = [
  {
    week: 12, fruit: 'ליים', fruitEmoji: '🍈',
    length: '5.4 ס"מ', weight: '14 גרם',
    development: 'אבן דרך חשובה: כל האיברים החיוניים נוכחים בגוף! הרפלקסים של העובר מתפתחים במהירות, והוא מסוגל לפתוח ולסגור את אצבעותיו, לבצע תנועות מציצה, ואפילו לכווץ את פניו. הכליות מתחילות לתפקד ולייצר שתן. מערכת העיכול מתחילה להתפתח, והמעיים חוזרים לתוך הבטן.',
    body: 'הרחם שלך מתרחב ויוצא מהאגן, מה שיכול להקל מעט על הלחץ על שלפוחית השתן. הבחילות ותסמיני בוקר נוספים מתחילים לעתים להירגע, ואת עשויה להרגיש עלייה ברמות האנרגיה. ייתכן שתשימי לב לכתמים כהים קטנים המופיעים על עור הפנים.',
    tips: 'הקפידי על תזונה מאוזנת ועשירה בסיבים, ברזל וסידן.קבעי תור לשקיפות עורפית אם עוד לא עשית זאת.המשיכי בתרגילי קיגל לחיזוק רצפת האגן.רענני את מלתחתך למכנסי הריון נוחים.',
  },
  {
    week: 22, fruit: 'פלפל אדום', fruitEmoji: '🌶️',
    length: '27.8 ס"מ', weight: '430 גרם',
    development: 'התינוק מתחיל לפתח שערות עדינות על הראש (Lanugo). העפעפיים מסוגלים להיפתח! החושים מתחדדים — הוא יכול לחוש מגע, אור וצליל.',
    body: 'אם זו הריון ראשון, ייתכן שתתחילי להרגיש "עומס" קל בתחתית הבטן עקב גודל הרחם. ייתכנו כאבי גב תחתון. סימני מתיחה עשויים להופיע — מרחי שמן או קרם להזנת העור.',
    tips: 'התחילי לתכנן את חדר התינוק — הזמן לארגן ולסדר.שתי הרבה מים — לפחות 2 ליטר ביום.אם את מרגישה כאבי גב, נסי תרגילי מתיחות עדינים.',
  },
  {
    week: 13, fruit: 'לימון', fruitEmoji: '🍋',
    length: '7.4 ס"מ', weight: '23 גרם',
    development: 'מיתרי הקול נוצרים, וטביעות האצבע הייחודיות מופיעות. המוח מפתח פיתולים מורכבים. העובר בולע ומתאמן על מציצה. השלייה מתפקדת במלואה.',
    body: 'ברוכה הבאה לשליש השני! רמות האנרגיה לרוב עולות, והבחילות שוככות. הרחם עולה מעל לאגן. ייתכנו שינויים קלים בחניכיים (דימום קל בצחצוח).',
    tips: 'הקפידי על צחצוח עדין ומעקב שיניים שגרתי.פנקי את עצמך במסאז\' הריון עדין.המשיכי לזוז בחוכמה ובפעילות גופנית מתונה.',
  },
  {
    week: 37, fruit: 'מנגולד', fruitEmoji: '🥬',
    length: '48.6 ס"מ', weight: '2.9 ק"ג',
    development: 'העובר נחשב כעת במועד (Full Term)! כל המערכות מוכנות לפעולה מחוץ לרחם. מחזורי שינה וערות קבועים מבוססים.',
    body: 'קשיי נשימה עשויים להירגע מעט אם העובר התבסס למטה, אך לחץ על האגן יגבר. ייתכנו התכווצויות שרירים והפרשה צמיגית (הפקק הרירי).',
    tips: 'הקשיבו לגופך ועקבי אחרי צירים.דברי עם בן/בת הזוג על ההכנה לשוב הביתה.נשמי ונוחי המון.',
  },
]

const POSTPARTUM_DATA = [
  {
    week: 7,
    milestone: '7 שבועות', milestoneEmoji: '🗣️',
    babyDev: 'התינוק מתחיל "לדבר" — מוציא סדרות של קולות ומגיב כשמדברים אליו. אחיזה מכוונת מתפתחת — הוא מנסה לתפוס חפצים. מתרגש כשרואה פנים מוכרות.',
    momRecovery: 'רוב הנשים מרגישות חזקות יותר. שרירי האגן מתחזקים (המשיכי בתרגילי קיגל!). אם חזרת לעבודה או מתכננת, זה זמן טוב להתחיל לחשוב על לוגיסטיקה.',
    tips: 'שחקי עם התינוק — משחק מול מראה, רעשנים, ספרי בד.אם את שואבת חלב, התחילי לבנות מלאי.תכנני מי יטפל בתינוק כשתחזרי לעבודה.',
  },
]

const SYMPTOM_MAP = [
  { keyword: 'בחילות', emoji: '🤢', label: 'בחילות' },
  { keyword: 'צרבת', emoji: '🔥', label: 'צרבת' },
  { keyword: 'כאבי גב', emoji: '🦴', label: 'כאבי גב' },
  { keyword: 'בצקות', emoji: '🦵', label: 'בצקות' },
  { keyword: 'נפוח', emoji: '🦵', label: 'רגליים נפוחות' },
  { keyword: 'קוצר נשימה', emoji: '😮‍💨', label: 'קוצר נשימה' },
  { keyword: 'עייפות', emoji: '😴', label: 'עייפות' },
  { keyword: 'התכווצויות', emoji: '💪', label: 'התכווצויות' },
  { keyword: 'סחרחורות', emoji: '😵', label: 'סחרחורות' },
  { keyword: 'צירים מדומים', emoji: '⚡', label: 'צירים מדומים' },
  { keyword: 'Braxton', emoji: '⚡', label: 'צירים מדומים' },
  { keyword: 'לחץ', emoji: '⬇️', label: 'לחץ באגן' },
  { keyword: 'תכיפות', emoji: '🚽', label: 'תכיפות במתן שתן' },
  { keyword: 'שתן', emoji: '🚽', label: 'תכיפות במתן שתן' },
  { keyword: 'דליות', emoji: '🩸', label: 'דליות' },
  { keyword: 'סימני מתיחה', emoji: '✨', label: 'סימני מתיחה' },
  { keyword: 'גודש', emoji: '🤧', label: 'גודש באף' },
]

const TIP_EMOJIS = ['💡', '📋', '🎯', '🛒', '🩺', '🧘', '💪', '🌙', '🥗', '👶']

function extractSymptoms(bodyText) {
  const found = []
  const seenLabels = new Set()
  for (const s of SYMPTOM_MAP) {
    if (bodyText.includes(s.keyword) && !seenLabels.has(s.label)) {
      found.push({ emoji: s.emoji, label: s.label })
      seenLabels.add(s.label)
      if (found.length >= 3) break
    }
  }
  return found
}

function parseTips(rawTips) {
  let cleaned = rawTips.replace(/^(טיפים|משימות|תזונה ובדיקות)\s*:?\s*/i, '')
  const parts = cleaned.split('.').map(t => t.trim()).filter(t => t.length > 10)
  return parts.slice(0, 3).map((text, i) => ({
    emoji: TIP_EMOJIS[i % TIP_EMOJIS.length],
    text,
  }))
}

function generateWeeklyEmailHtml(firstName, weekData) {
  const progressPercent = Math.round((weekData.week / 40) * 100)
  const weeksRemaining = 40 - weekData.week
  const symptoms = extractSymptoms(weekData.body)
  const tips = parseTips(weekData.tips)
  const fruitImageUrl = `${WEEKLY_IMAGE_BASE}/pre-${weekData.week}.png`

  const symptomHtml = symptoms.length > 0 ? `
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        ${symptoms.map((s, i) => `
          ${i > 0 ? '<td width="4%"></td>' : ''}
          <td style="background:#fff;border-radius:12px;padding:14px 16px;text-align:center;border:1.5px solid #e8daf5;">
            <div style="font-size:24px;margin-bottom:6px;">${s.emoji}</div>
            <p style="margin:0;font-size:12px;font-weight:700;color:#5a4470;">${s.label}</p>
          </td>
        `).join('')}
      </tr>
    </table>
  ` : ''

  const tipsHtml = tips.map((tip, i) => `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:${i < tips.length - 1 ? '18' : '0'}px;">
      <tr>
        <td style="vertical-align:top;padding-left:16px;">
          <p style="margin:0 0 4px;font-size:14px;font-weight:700;color:#3b1f6b;">${tip.emoji} ${tip.text.substring(0, 40)}${tip.text.length > 40 ? '' : ''}</p>
          <p style="margin:0;font-size:13px;line-height:1.75;color:#7a6090;">${tip.text}</p>
        </td>
        <td width="48" style="vertical-align:top;">
          <div style="width:42px;height:42px;background:#f0e8ff;border-radius:12px;text-align:center;line-height:42px;font-size:20px;">${tip.emoji}</div>
        </td>
      </tr>
    </table>
    ${i < tips.length - 1 ? '<div style="height:1px;background:#f0e8ff;margin-bottom:18px;"></div>' : ''}
  `).join('')

  const devSentences = weekData.development.split(/(?<=[.!])\s+/).slice(0, 3).join(' ')

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta name="color-scheme" content="light only"/>
  <meta name="supported-color-modes" content="light"/>
  <title>Nesty — שבוע ${weekData.week} 🌿</title>
  <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800&display=swap" rel="stylesheet"/>
  <style>:root { color-scheme: light only; }</style>
</head>
<body style="margin:0;padding:0;background:#f5f0fa;font-family:'Heebo',sans-serif;direction:rtl;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0fa;direction:rtl;">
  <tr>
    <td align="center" style="padding:40px 16px 64px;">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;direction:rtl;">

        <!-- HEADER -->
        <tr>
          <td style="padding-bottom:28px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <a href="https://nestyil.com" style="text-decoration:none;">
                    <img src="https://nestyil.com/Nesty_logo.png" alt="Nesty" style="height:40px;width:auto;display:block;" />
                  </a>
                </td>
                <td align="left">
                  <span style="font-size:12px;color:#a087c0;font-weight:600;">שבוע ${weekData.week} · העדכון שלך</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- HERO CARD -->
        <tr>
          <td style="background:linear-gradient(145deg,#6a35b0 0%,#9b62d4 60%,#c4a0e8 100%);border-radius:24px;padding:44px 40px 40px;overflow:hidden;">
            <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.08em;color:#ffffffa6;text-transform:uppercase;">העדכון השבועי שלך</p>
            <h1 style="margin:0 0 10px;font-size:46px;font-weight:800;color:#ffffff;line-height:1.1;">שבוע ${weekData.week}</h1>
            <p style="margin:0 0 28px;font-size:16px;color:#ffffffe6;line-height:1.8;font-weight:400;">
              היי <strong style="font-weight:800;color:#ffffff;">${firstName}</strong> — הגעת לשבוע ${weekData.week}! התינוק שלך בגודל של ${weekData.fruit} ומתפתח בקצב מדהים. 💜
            </p>
            <div style="background:#ffffff33;border-radius:100px;height:7px;margin-bottom:9px;">
              <div style="background:#ffffff;height:7px;width:${progressPercent}%;border-radius:100px;"></div>
            </div>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="right"><span style="font-size:12px;color:#ffffff8c;">שבוע 1</span></td>
                <td align="center"><span style="font-size:12px;color:#ffffff;font-weight:700;">${progressPercent}% הושלם ✨</span></td>
                <td align="left"><span style="font-size:12px;color:#ffffff8c;">שבוע 40</span></td>
              </tr>
            </table>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- BABY SIZE CARD -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:20px;border:1.5px solid #e8daf5;">
            <!-- Hero image -->
            <img src="${fruitImageUrl}" alt="${weekData.fruit}" width="520" height="260" style="display:block;width:100%;max-width:100%;height:260px;border-radius:14px;object-fit:cover;object-position:center;margin-bottom:14px;" />
            <!-- Caption -->
            <div style="text-align:center;margin-bottom:18px;">
              <p style="margin:0 0 2px;font-size:22px;font-weight:800;color:#3b1f6b;">בגודל של ${weekData.fruit}</p>
              <p style="margin:0;font-size:11px;font-weight:700;color:#a087c0;letter-spacing:0.05em;">גודל התינוק השבוע</p>
            </div>
            <!-- 3 metric boxes side-by-side -->
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="32%" style="background:#faf6ff;border-radius:14px;padding:14px 12px;border:1.5px solid #e8daf5;text-align:center;">
                  <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:0.08em;color:#a087c0;text-transform:uppercase;">אורך</p>
                  <p style="margin:0;font-size:20px;font-weight:800;color:#3b1f6b;line-height:1.2;">${weekData.length}</p>
                </td>
                <td width="2%"></td>
                <td width="32%" style="background:#faf6ff;border-radius:14px;padding:14px 12px;border:1.5px solid #e8daf5;text-align:center;">
                  <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:0.08em;color:#a087c0;text-transform:uppercase;">משקל</p>
                  <p style="margin:0;font-size:20px;font-weight:800;color:#3b1f6b;line-height:1.2;">${weekData.weight}</p>
                </td>
                <td width="2%"></td>
                <td width="32%" style="background:linear-gradient(135deg,#ede0ff,#dcc8f8);border-radius:14px;padding:14px 12px;border:1.5px solid #d0b0f0;text-align:center;">
                  <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:0.08em;color:#7c4dbd;text-transform:uppercase;">נותרו</p>
                  <p style="margin:0;font-size:20px;font-weight:800;color:#3b1f6b;line-height:1.2;">${weeksRemaining} <span style="font-size:12px;color:#8a5dc0;font-weight:500;">שבועות</span></p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- BABY DEVELOPMENT -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:32px 36px;border:1.5px solid #e8daf5;">
            <div style="display:inline-block;background:#f0e8ff;border-radius:100px;padding:6px 16px;margin-bottom:18px;">
              <span style="font-size:12px;font-weight:700;color:#7c4dbd;">👶 התפתחות התינוק</span>
            </div>
            <h2 style="margin:0 0 14px;font-size:24px;font-weight:800;color:#3b1f6b;">מה קורה בפנים 🔬</h2>
            <p style="margin:0;font-size:15px;line-height:1.9;color:#5a4470;">${devSentences}</p>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- MOM'S BODY -->
        <tr>
          <td style="background:#fdf6ff;border-radius:20px;padding:32px 36px;border:1.5px solid #e0ccf5;">
            <div style="display:inline-block;background:#ead5ff;border-radius:100px;padding:6px 16px;margin-bottom:18px;">
              <span style="font-size:12px;font-weight:700;color:#7c4dbd;">🤰 הגוף שלך השבוע</span>
            </div>
            <h2 style="margin:0 0 14px;font-size:24px;font-weight:800;color:#3b1f6b;">איך את עשויה להרגיש 💜</h2>
            <p style="margin:0 0 20px;font-size:15px;line-height:1.9;color:#5a4470;">${weekData.body}</p>
            ${symptomHtml}
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- TIPS -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:32px 36px;border:1.5px solid #e8daf5;">
            <div style="display:inline-block;background:#f0e8ff;border-radius:100px;padding:6px 16px;margin-bottom:22px;">
              <span style="font-size:12px;font-weight:700;color:#7c4dbd;">💡 טיפים לשבוע ${weekData.week}</span>
            </div>
            ${tipsHtml}
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- NESTY CTA -->
        <tr>
          <td style="background:linear-gradient(145deg,#3b1f6b 0%,#5c3490 100%);border-radius:20px;padding:32px 36px;text-align:center;">
            <div style="display:inline-block;background:#ffffff1f;border-radius:100px;padding:6px 16px;margin-bottom:20px;">
              <span style="font-size:12px;font-weight:700;color:#d4b0f5;">✨ צ׳קליסט ורשימה</span>
            </div>
            <h2 style="margin:0 0 14px;font-size:22px;font-weight:700;color:#f5eeff;line-height:1.4;">תפקדי את הרשימה ותתקדמי 💜</h2>
            <p style="margin:0 0 28px;font-size:14px;color:#ffffffa6;line-height:1.8;">הצ׳קליסט מחכה לך באפליקציה — סמני מה כבר הספקת ותראי כמה התקדמת! ✨</p>
            <a href="https://nestyil.com/checklist" style="display:inline-block;background:linear-gradient(135deg,#c4a0e8,#9b62d4);color:#ffffff;font-size:14px;font-weight:700;letter-spacing:0.02em;text-decoration:none;padding:15px 36px;border-radius:100px;">פתחי את Nesty</a>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- WARM CLOSING -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:28px 36px;border:1.5px solid #e8daf5;text-align:center;">
            <p style="margin:0 0 8px;font-size:28px;">🌸</p>
            <p style="margin:0;font-size:15px;line-height:1.8;color:#5a4470;">
              שבוע ${weekData.week} הוא רגע מדהים במסע שלך.<br/>
              <strong style="color:#7c4dbd;">אנחנו כאן איתך — כל צעד בדרך.</strong>
            </p>
          </td>
        </tr>

        <!-- FOOTER -->
        <tr>
          <td style="padding:30px 0 0;text-align:center;">
            <a href="https://nestyil.com" style="text-decoration:none;">
              <img src="https://nestyil.com/Nesty_logo.png" alt="Nesty" style="height:28px;width:auto;margin-bottom:12px;" />
            </a>
            <p style="margin:0 0 8px;font-size:13px;color:#a087c0;">נשלח באהבה על ידי <strong style="color:#7c4dbd;">Nesty</strong></p>
            <p style="margin:0;font-size:12px;color:#bca8d4;">
              <a href="#" style="color:#9070b8;text-decoration:underline;">הסרה מרשימת התפוצה</a>
            </p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}

function generatePostpartumEmailHtml(firstName, weekData) {
  const tips = weekData.tips.split('.').map(t => t.trim()).filter(t => t.length > 10).slice(0, 3)
  const tipEmojis = ['💡', '📋', '🎯']
  const heroImageUrl = `${WEEKLY_IMAGE_BASE}/post-${weekData.week}.png`

  const tipsHtml = tips.map((tip, i) => `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:${i < tips.length - 1 ? '18' : '0'}px;">
      <tr>
        <td style="vertical-align:top;padding-left:16px;">
          <p style="margin:0;font-size:14px;line-height:1.8;color:#5a4470;">${tip}</p>
        </td>
        <td width="48" style="vertical-align:top;">
          <div style="width:42px;height:42px;background:#f0e8ff;border-radius:12px;text-align:center;line-height:42px;font-size:20px;">${tipEmojis[i] || '💡'}</div>
        </td>
      </tr>
    </table>
    ${i < tips.length - 1 ? '<div style="height:1px;background:#f0e8ff;margin-bottom:18px;"></div>' : ''}
  `).join('')

  const babyDevShort = weekData.babyDev.split(/(?<=[.!])\s+/).slice(0, 3).join(' ')

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta name="color-scheme" content="light only"/>
  <title>Nesty — ${weekData.milestone}</title>
  <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800&display=swap" rel="stylesheet"/>
  <style>:root { color-scheme: light only; }</style>
</head>
<body style="margin:0;padding:0;background:#f5f0fa;font-family:'Heebo',sans-serif;direction:rtl;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0fa;direction:rtl;">
  <tr>
    <td align="center" style="padding:40px 16px 64px;">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;direction:rtl;">

        <!-- HEADER -->
        <tr>
          <td style="padding-bottom:28px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <a href="https://nestyil.com" style="text-decoration:none;">
                    <img src="https://nestyil.com/Nesty_logo.png" alt="Nesty" style="height:40px;width:auto;display:block;" />
                  </a>
                </td>
                <td align="left">
                  <span style="font-size:12px;color:#a087c0;font-weight:600;">שבוע ${weekData.week} אחרי לידה · העדכון שלך</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- HERO CARD -->
        <tr>
          <td style="background:linear-gradient(145deg,#5c3490 0%,#9b62d4 50%,#e8a0d0 100%);border-radius:24px;padding:44px 40px 40px;overflow:hidden;text-align:center;">
            <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.08em;color:#ffffffa6;text-transform:uppercase;">העדכון השבועי אחרי לידה</p>
            <h1 style="margin:0 0 14px;font-size:40px;font-weight:800;color:#ffffff;line-height:1.2;">${weekData.milestone}</h1>
            <p style="margin:0;font-size:16px;color:#ffffffe6;line-height:1.8;font-weight:400;">
              היי <strong style="font-weight:800;color:#ffffff;">${firstName}</strong> — עברו ${weekData.week} שבועות מהלידה! איך את ואיך הקטנצ׳יק? 💜
            </p>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- BABY HERO IMAGE CARD -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:20px;border:1.5px solid #e8daf5;">
            <img src="${heroImageUrl}" alt="${weekData.milestone}" width="520" height="260" style="display:block;width:100%;max-width:100%;height:260px;border-radius:14px;object-fit:cover;object-position:center;margin-bottom:14px;" />
            <div style="text-align:center;">
              <p style="margin:0 0 2px;font-size:22px;font-weight:800;color:#3b1f6b;">${weekData.milestone}</p>
              <p style="margin:0;font-size:11px;font-weight:700;color:#a087c0;letter-spacing:0.05em;">אבן הדרך של השבוע</p>
            </div>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- BABY DEVELOPMENT -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:32px 36px;border:1.5px solid #e8daf5;">
            <div style="display:inline-block;background:#e8f5e9;border-radius:100px;padding:6px 16px;margin-bottom:18px;">
              <span style="font-size:12px;font-weight:700;color:#2e7d32;">👶 התפתחות התינוק</span>
            </div>
            <h2 style="margin:0 0 14px;font-size:24px;font-weight:800;color:#3b1f6b;">מה התינוק עושה השבוע</h2>
            <p style="margin:0;font-size:15px;line-height:1.9;color:#5a4470;">${babyDevShort}</p>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- MOM RECOVERY -->
        <tr>
          <td style="background:#fdf6ff;border-radius:20px;padding:32px 36px;border:1.5px solid #e0ccf5;">
            <div style="display:inline-block;background:#ead5ff;border-radius:100px;padding:6px 16px;margin-bottom:18px;">
              <span style="font-size:12px;font-weight:700;color:#7c4dbd;">🌸 ההחלמה שלך</span>
            </div>
            <h2 style="margin:0 0 14px;font-size:24px;font-weight:800;color:#3b1f6b;">איך את עשויה להרגיש 💜</h2>
            <p style="margin:0;font-size:15px;line-height:1.9;color:#5a4470;">${weekData.momRecovery}</p>
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- TIPS -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:32px 36px;border:1.5px solid #e8daf5;">
            <div style="display:inline-block;background:#f0e8ff;border-radius:100px;padding:6px 16px;margin-bottom:22px;">
              <span style="font-size:12px;font-weight:700;color:#7c4dbd;">💡 טיפים לשבוע ${weekData.week}</span>
            </div>
            ${tipsHtml}
          </td>
        </tr>

        <tr><td style="height:10px;"></td></tr>

        <!-- WARM CLOSING -->
        <tr>
          <td style="background:#fff;border-radius:20px;padding:28px 36px;border:1.5px solid #e8daf5;text-align:center;">
            <p style="margin:0 0 8px;font-size:28px;">🌸</p>
            <p style="margin:0;font-size:15px;line-height:1.8;color:#5a4470;">
              שבוע ${weekData.week} אחרי לידה — את עושה עבודה מדהימה.<br/>
              <strong style="color:#7c4dbd;">אנחנו כאן איתך — כל צעד בדרך.</strong>
            </p>
          </td>
        </tr>

        <!-- FOOTER -->
        <tr>
          <td style="padding:30px 0 0;text-align:center;">
            <a href="https://nestyil.com" style="text-decoration:none;">
              <img src="https://nestyil.com/Nesty_logo.png" alt="Nesty" style="height:28px;width:auto;margin-bottom:12px;" />
            </a>
            <p style="margin:0 0 8px;font-size:13px;color:#a087c0;">נשלח באהבה על ידי <strong style="color:#7c4dbd;">Nesty</strong></p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}

mkdirSync(OUT_DIR, { recursive: true })
for (const wd of WEEKLY_DATA) {
  const html = generateWeeklyEmailHtml('תום', wd)
  const path = resolve(OUT_DIR, `week-${wd.week}.html`)
  writeFileSync(path, html, 'utf8')
  console.log(`✓ wrote ${path}`)
}
for (const wd of POSTPARTUM_DATA) {
  const html = generatePostpartumEmailHtml('תום', wd)
  const path = resolve(OUT_DIR, `postpartum-week-${wd.week}.html`)
  writeFileSync(path, html, 'utf8')
  console.log(`✓ wrote ${path}`)
}
console.log('\nOpen in browser via dev server:')
console.log('  http://localhost:5173/email-previews/week-12.html')
console.log('  http://localhost:5173/email-previews/week-13.html')
console.log('  http://localhost:5173/email-previews/week-37.html')
console.log('  http://localhost:5173/email-previews/postpartum-week-7.html')
