# -*- coding: utf-8 -*-
import json, urllib.parse
from datetime import date

TODAY = date(2026,7,21)
PERK = "דבר אחד אחרון כדי שלא תפספסי - מחכה לך מאיתנו מתנה באיזור המתנות באתר: 15% הנחה על כל האתר של Supherb, כולל כפל מבצעים! ההטבה עד סוף החודש ☺️"

ASK_FEEDBACK = "ממש חשוב לי לשמוע ממך על החוויה שלך עד עכשיו עם Nesty - מה אהבת יותר או פחות, ואם יש פיצ׳רים שחסרים לך שנוכל לשפר או לבנות עבורך."
SHARE_NUDGE = "ואם עוד לא שיתפת את הרשימה עם המשפחה והחברים - זה בדיוק מה שמתחיל להביא מתנות :)"
ASK_STARTED = "אשמח לשמוע איך ההתחלה שלך עם Nesty, ואם בא לך עזרה בבניית הרשימה או שיש שאלה כלשהי - אני ממש כאן בשבילך."

CLAUSE = {"champion":"השקעת ברשימה וקיבלת מתנות ראשונות","super":"בנית רשימה יפה עם המון מוצרים","active":"התחלת להוסיף מוצרים לרשימה","started":"הוספת מוצר ראשון לרשימה"}

# (parent_item_id, name, phone, tier, due_date(or None), signup_date)
users = [
("3091443506","קורל","0502579777","super",date(2026,11,29),date(2026,7,16)),
("3070655916","מעיין הירש","+972507107631","super",None,date(2026,5,8)),
("3070617419","מיקה ארגוב","+972546806000","active",date(2026,7,20),date(2026,7,6)),
("3099632501","אריאל","+972506301834","started",date(2027,2,22),date(2026,7,20)),
("3099632502","מלנה אלמוג","+972539639911","active",date(2027,3,22),date(2026,7,20)),
("3099637512","פז קיאני","+972526923369","super",date(2026,9,16),date(2026,7,19)),
]

def opener(due, signup):
    if due is not None and due >= TODAY and (due-TODAY).days <= 35:
        return ("due","ראיתי שהתאריך המשוער כבר מתקרב, אז קודם כל המון בהצלחה ושיעבור בבריאות ובקלות 🙏🏽")
    if due is not None and due < TODAY:
        return ("due","ראיתי שהתאריך המשוער שלך כבר מאחורייך - מקווה שהכול עבר בשלום ומזל טוב! 💜")
    d=(TODAY-signup).days
    if d<=7: s="הצטרפת אלינו ממש השבוע"
    elif d<=14: s="הצטרפת אלינו בשבוע שעבר"
    elif d<=35: s="הצטרפת אלינו לפני כמה שבועות"
    elif d<=90: s="את איתנו כבר מעל חודש"
    else: s="את כבר איתנו כמה חודשים"
    return ("signup","אני רואה ש"+s)

def build(name, tier, due, signup):
    fn = name.split()[0]
    b1 = f"היי {fn} 💜\nנעים להכיר, אני תם - הפאונדר של Nesty."
    kind, b2 = opener(due, signup)
    join = "וכבר " if kind=="signup" else "ואיזה כיף ש"
    if tier=="user":
        b3 = None
    else:
        clause = f"{join}{CLAUSE[tier]} 🪺"
        if tier in ("champion",):
            ask = ASK_FEEDBACK
        elif tier in ("super","active"):
            ask = ASK_FEEDBACK + " " + SHARE_NUDGE
        else:
            ask = ASK_STARTED
        b3 = clause + "\n" + ask
    parts = [b1, b2]
    if b3: parts.append(b3)
    parts.append(PERK)
    return "\n\n".join(parts)

def intl(phone):
    d = ''.join(c for c in phone if c.isdigit())
    if d.startswith("972"): return d
    if d.startswith("0"): return "972"+d[1:]
    return d

out=[]
for pid,name,phone,tier,due,signup in users:
    msg = build(name,tier,due,signup)
    wa = "https://web.whatsapp.com/send?phone="+intl(phone)+"&text="+urllib.parse.quote(msg, safe="")
    cv = {"status":{"label":"לא נשלח"},"date0":{"date":"2026-07-21"},"long_text_mm57qvvc":msg,"link_mm58wa76":{"url":wa,"text":"פתח וואטסאפ"}}
    out.append({"parent":pid,"cv":cv})

# emit batched create_subitem mutation
decl=[];body=[];var={}
for i,o in enumerate(out):
    decl.append(f"$v{i}:JSON!")
    body.append(f's{i}: create_subitem(parent_item_id:{o["parent"]}, item_name:"וואטסאפ - הודעת פתיחה", column_values:$v{i}, create_labels_if_missing:true){{id}}')
    var[f"v{i}"]=json.dumps(o["cv"],ensure_ascii=False)
q="mutation("+",".join(decl)+"){"+" ".join(body)+"}"
json.dump({"query":q,"variables":json.dumps(var,ensure_ascii=False)}, open("/sessions/elegant-ecstatic-cray/mnt/Nesty/monday/.sync_tmp/p_outreach.json","w"), ensure_ascii=False)
# preview one message
print(out[0]["cv"]["long_text_mm57qvvc"])
print("---LINK---")
print(out[0]["cv"]["link_mm58wa76"]["url"][:120])
print("count",len(out))
