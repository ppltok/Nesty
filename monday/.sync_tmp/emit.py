import json, os
BASE=os.path.dirname(os.path.abspath(__file__))
creates=json.load(open(os.path.join(BASE,"creates.json")))
updates=json.load(open(os.path.join(BASE,"updates.json")))
moves=json.load(open(os.path.join(BASE,"moves.json")))
BID="5100172792"

def emit_creates(items):
    decl=[]; body=[]; var={}
    for i,c in enumerate(items):
        decl.append(f"$n{i}:String!,$v{i}:JSON!")
        body.append(f'c{i}: create_item(board_id:{BID}, group_id:"{c["group_id"]}", item_name:$n{i}, column_values:$v{i}, create_labels_if_missing:true){{id}}')
        var[f"n{i}"]=c["name"]; var[f"v{i}"]=json.dumps(c["cv"],ensure_ascii=False)
    q="mutation("+",".join(decl)+"){"+" ".join(body)+"}"
    return {"query":q,"variables":json.dumps(var,ensure_ascii=False)}

def emit_updates(items):
    decl=[]; body=[]; var={}
    for i,c in enumerate(items):
        decl.append(f"$v{i}:JSON!")
        body.append(f'u{i}: change_multiple_column_values(board_id:{BID}, item_id:{c["item_id"]}, column_values:$v{i}, create_labels_if_missing:true){{id}}')
        var[f"v{i}"]=json.dumps(c["cv"],ensure_ascii=False)
    q="mutation("+",".join(decl)+"){"+" ".join(body)+"}"
    return {"query":q,"variables":json.dumps(var,ensure_ascii=False)}

def emit_moves(items):
    decl=[]; body=[]; var={}
    for i,c in enumerate(items):
        decl.append(f"$v{i}:JSON!")
        body.append(f'mv{i}: move_item_to_group(item_id:{c["item_id"]}, group_id:"{c["group_id"]}"){{id}} u{i}: change_multiple_column_values(board_id:{BID}, item_id:{c["item_id"]}, column_values:$v{i}, create_labels_if_missing:true){{id}}')
        var[f"v{i}"]=json.dumps(c["cv"],ensure_ascii=False)
    q="mutation("+",".join(decl)+"){"+" ".join(body)+"}"
    return {"query":q,"variables":json.dumps(var,ensure_ascii=False)}

# single test create (index -1: the super w/ phone+feeling)
test=emit_creates([creates[7]])
json.dump(test, open(os.path.join(BASE,"p_test.json"),"w"), ensure_ascii=False)
# full payloads
json.dump(emit_creates(creates), open(os.path.join(BASE,"p_creates.json"),"w"), ensure_ascii=False)
def chunks(l,n):
    for i in range(0,len(l),n): yield l[i:i+n]
for j,ch in enumerate(chunks(updates,10)):
    json.dump(emit_updates(ch), open(os.path.join(BASE,f"p_upd_{j}.json"),"w"), ensure_ascii=False)
json.dump(emit_moves(moves), open(os.path.join(BASE,"p_moves.json"),"w"), ensure_ascii=False)
print("test item:", creates[7]["name"], creates[7]["uid"])
print(open(os.path.join(BASE,"p_test.json")).read())
print("num update chunks:", (len(updates)+9)//10)
