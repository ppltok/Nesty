import json, re, os

BASE = os.path.dirname(os.path.abspath(__file__))
rows = json.load(open(os.path.join(BASE,"rows.json")))

# board matches: user_id -> {item_id, group}
existing = {
"3a2c9ba4-1ccf-436d-8ee1-98cdef52e588":("3070655916","group_mm56ge2f"),
"12a61885-ce3c-4fed-9d9a-f6d32b307310":("3070631204","group_mm56k576"),
"415f4fb7-87ba-4503-9395-5e7da93e4d57":("3070641687","group_mm56k576"),
"65c1253c-d3f8-4b02-99ae-e04987d407df":("3070655311","group_mm56k576"),
"50b5b96a-5f28-4ad5-8718-8352d0fa780a":("3070653766","group_mm56k576"),
"67a1195a-d278-4583-a51c-e46e7a2a5514":("3070655379","group_mm56k576"),
"50a49f3b-1a23-49ea-9032-13dc8b343e37":("3070654738","group_mm56k576"),
"717e33b2-2707-4556-b3ef-6cf8d39a3b3c":("3070639477","group_mm56k576"),
"9a62db74-ecd0-4f7b-83bc-d3fd12038b84":("3070617416","group_mm56k576"),
"b0241ea5-169d-46db-aaf9-d4ad60995c4d":("3070615027","group_mm56k576"),
"b485ce37-bb3e-40ee-b21f-ed94dff8cfd5":("3070634620","group_mm56k576"),
"c197d1b0-bb2e-474d-be3e-8151eed05f91":("3070626226","group_mm56k576"),
"f49e0794-dee7-47be-b411-93d36ab93d63":("3070635168","group_mm56k576"),
"e4cd9588-f256-44bf-8d1a-76a54c5e2343":("3070643622","group_mm56k576"),
"e77c9dbd-20be-4433-a05c-4ad354baccb7":("3070627068","group_mm56k576"),
"f8f83f50-fda8-4491-a94f-e67a36eee9d2":("3070628681","group_mm56k576"),
"f2c022af-0f8a-485f-a319-7d96a56df882":("3070626958","group_mm56k576"),
"f019a255-8f42-44dc-8e5e-8e619d677347":("3070628244","group_mm56k576"),
"64e2cfb9-af1b-44e5-a799-d7f09b14013d":("3092328909","group_mm56k576"),
"f0d69fa1-1906-49a7-ad23-922b3144d7da":("3093815538","group_mm56k576"),
"e4eda9dd-99b0-44ec-9e9c-895f965715c9":("3070633013","group_mm56t9ws"),
"4e81c4ee-1113-4eb8-a814-17f582ec6f22":("3070633337","group_mm56t9ws"),
"dd9eb8f0-014d-47e6-aeec-b7fd11b62366":("3070637733","group_mm56t9ws"),
"77b516ce-88e2-496e-94d4-7f64bbd17818":("3070642446","group_mm56t9ws"),
"c6ebcae6-96de-48fa-bbe8-103568b0b6d9":("3070641866","group_mm56t9ws"),
"1e646e7d-8137-4a6a-b4ef-23e418526be2":("3070630725","group_mm56t9ws"),
"3204dcc0-2bcf-4b59-8d7e-d6085c48c719":("3070614301","group_mm56t9ws"),
"c6ab2c19-628b-4d8e-8a41-a09a9d6ffbd1":("3070616797","group_mm56t9ws"),
"5e26e233-fa33-4e54-97ef-833a171cb7d8":("3070608696","group_mm56t9ws"),
"4655b9fc-21e0-45ba-8604-3c915f5df0fd":("3070625951","group_mm56t9ws"),
"672157dd-384a-471c-966c-68bd7d4e270e":("3070608803","group_mm56t9ws"),
"6d02110a-6fbb-4694-ade6-6d9fa503e502":("3070614746","group_mm56t9ws"),
"767fbf32-9e1f-43c2-87d7-2e5e8f4af670":("3070617419","group_mm56t9ws"),
"701d7cf3-8ff3-4a01-8c21-0edbb86f7f51":("3070609198","group_mm56t9ws"),
"ce4c713b-67a3-41c6-b16d-842b680d76a8":("3070626322","group_mm56t9ws"),
"b6f764e0-5fbb-42dd-a3e8-91a93bc15bd6":("3070634212","group_mm56t9ws"),
"d925dc94-fa8c-46db-852b-c7af21b7f6b6":("3070609150","group_mm56t9ws"),
"bb3be082-a98a-40f8-b68e-61150ac8ddb0":("3070626214","group_mm56t9ws"),
"4471c458-7800-447a-a06f-3cc010999c8b":("3079439711","group_mm56t9ws"),
"deee5f4c-1170-403e-a048-cb7e0c1a3fd8":("3079439898","group_mm56t9ws"),
"9a93beb1-fc7b-4a06-9b7c-32bcc68f7f54":("3091429153","group_mm56t9ws"),
"9dafb662-d27e-42a8-9a93-359c75136c70":("3091471762","group_mm56t9ws"),
"476fa79b-385d-4044-9c0d-471a45dad94f":("3093872400","group_mm56t9ws"),
"c84b94c5-fa4a-461b-b9b0-d881e7f0cbf7":("3093791744","group_mm56t9ws"),
"40ba9b6f-80e3-4497-bbfd-8a7de774c9c0":("3070578287","group_mm56q05v"),
"a6768e22-1432-4c8b-98c4-fe3f920373f6":("3070566404","group_mm56q05v"),
"fdb41aca-2a30-4411-867b-dc451df10cdf":("3070570945","group_mm56q05v"),
"738374fd-b30a-48c4-9c91-827f0d32ab1d":("3070579114","group_mm56q05v"),
"90852a0a-4d25-401c-bb8e-8e1d30bb203a":("3070570946","group_mm56q05v"),
"886093de-b7a7-4143-a462-1b81943fc97d":("3070566108","group_mm56q05v"),
"cba9cb31-d26a-48dc-9f18-e592c29c5cb1":("3070566955","group_mm56q05v"),
"110a61b8-6441-4010-b210-2552d4130530":("3070623357","group_mm56q05v"),
"405b95ea-6869-4810-92eb-470967669a0a":("3070588176","group_mm56q05v"),
"befb035c-489d-420f-850d-07aca3d77f5e":("3070626794","group_mm56q05v"),
"5e4f1ad3-6c5c-48ea-8af8-4bedf62f5f74":("3093823688","group_mm56q05v"),
"00b9c012-5c02-4e88-a777-d17b21441e8f":("3091443506","group_mm56q05v"),
"5e5920f8-4819-4e10-a436-5d66031ea922":("3070527762","group_mm56ev8p"),
"c75375d6-0a77-4e2c-b7f1-12b25d1b0cfa":("3070524150","group_mm56ev8p"),
"e872e10f-5514-443c-bf93-e1c541d47e71":("3070527603","group_mm56ev8p"),
"76fa169f-911d-4d67-b9c4-a7b6bbd663a7":("3070527997","group_mm56ev8p"),
"d2a744d8-2d60-4dc0-848a-a92c3f4d55e9":("3070527604","group_mm56ev8p"),
"2a4eb0a6-511d-4969-851e-398a43fa1a27":("3070524323","group_mm56ev8p"),
"94b9f343-af1e-4194-98eb-027074b9880d":("3070580161","group_mm56ev8p"),
"40960315-a027-4258-8607-f27e6a7187b8":("3070573263","group_mm56ev8p"),
"aa8220a4-08d0-46d0-9c2b-33cd5c67b491":("3070576381","group_mm56ev8p"),
"32ce0e5a-43f6-4d56-813c-bb9176967865":("3070625816","group_mm56ev8p"),
}

grp = {"user":"group_mm56ge2f","started":"group_mm56k576","active":"group_mm56t9ws","super":"group_mm56q05v","champion":"group_mm56ev8p"}
lbl = {"user":"User","started":"Started","active":"Active","super":"Super user","champion":"Champion"}

def cb(b): return {"checked":"true"} if b else {"checked":"false"}

def build_cv(r, is_create):
    cv={}
    cv["email_mm56v6t4"]={"email":r["email"],"text":r["email"]}
    ph=re.sub(r"[^0-9]","",r["phone"] or "")
    if ph: cv["phone_mm56jxex"]={"phone":ph,"countryShortName":"IL"}
    cv["boolean_mm56zqqd"]=cb(r["whatsapp_opt_in"])
    cv["boolean_mm56ybra"]=cb(r["test_account"])
    if r["signup_date"]: cv["date_mm56986w"]={"date":r["signup_date"]}
    cv["boolean_mm56j8ch"]=cb(r["marketing_emails"])
    cv["boolean_mm5619ft"]=cb(r["email_notifications"])
    if r["due_date"]: cv["date_mm5696wf"]={"date":r["due_date"]}
    if r["preg_week"] is not None: cv["numeric_mm56ad5w"]=str(r["preg_week"])
    cv["boolean_mm56kb8z"]=cb(r["past_due"])
    cv["boolean_mm56bhmm"]=cb(r["first_time_parent"])
    if r["feeling"]: cv["color_mm56w76c"]={"label":r["feeling"]}
    cv["color_mm566gts"]={"label":lbl[r["tier"]]}
    cv["boolean_mm56g9m9"]=cb(r["onboarding_done"])
    cv["numeric_mm56h6m0"]=str(r["items"])
    if r["days_to_first_item"] is not None: cv["numeric_mm56hyrs"]=str(r["days_to_first_item"])
    cv["numeric_mm565kn9"]=str(r["gifts_received"])
    cv["numeric_mm56b93r"]=str(r["reg_value"])
    cv["boolean_mm56k5nc"]=cb(r["via_extension"])
    cv["boolean_mm56jzvh"]=cb(r["sharer"])
    cv["boolean_mm56nd5h"]=cb(r["network_reached"])
    cv["boolean_mm56b2yz"]=cb(r["self_fulfiller"])
    cv["boolean_mm56z1sa"]=cb(r["has_coparent"])
    cv["boolean_mm56gy4k"]=cb(r["price_alert_sent"])
    if r["registry_slug"]: cv["link_mm56y6qx"]={"url":"https://nestyil.com/registry/"+r["registry_slug"],"text":"Open registry"}
    if r["last_activity"]: cv["date_mm56wmzz"]={"date":r["last_activity"]}
    cv["text_mm56rdey"]=r["user_id"]
    if is_create:
        cv["color_mm56frxw"]={"label":"Not contacted"}
    return cv

creates=[]; updates=[]; moves=[]
for r in rows:
    uid=r["user_id"]; tier=r["tier"]
    if uid in existing:
        item_id, cur_grp = existing[uid]
        cv=build_cv(r, False)
        target=grp[tier]
        if cur_grp!=target:
            moves.append({"item_id":item_id,"group_id":target,"cv":cv,"uid":uid,"name":r["name"]})
        else:
            updates.append({"item_id":item_id,"cv":cv,"uid":uid,"name":r["name"]})
    else:
        cv=build_cv(r, True)
        creates.append({"group_id":grp[tier],"name":r["name"],"cv":cv,"uid":uid,"tier":tier})

json.dump(creates, open(os.path.join(BASE,"creates.json"),"w"), ensure_ascii=False)
json.dump(updates, open(os.path.join(BASE,"updates.json"),"w"), ensure_ascii=False)
json.dump(moves, open(os.path.join(BASE,"moves.json"),"w"), ensure_ascii=False)
print("creates",len(creates),"updates",len(updates),"moves",len(moves))
print("MOVES:", [(m["uid"],m["name"],m["group_id"]) for m in moves])
print("CREATES:", [(c["uid"],c["name"],c["tier"]) for c in creates])
