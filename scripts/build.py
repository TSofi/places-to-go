"""places.refined.json + manual review -> places.app.json (what the app loads)."""
import json, pathlib, re, sys
sys.stdout.reconfigure(encoding="utf-8")
d = pathlib.Path(__file__).resolve().parent.parent / "data"
P = {o["id"]: o for o in json.loads((d/"places.refined.json").read_text("utf-8"))}
REJECT = {5,13,15,19,35,52,58,84,85,86,87,92,93,112,144,160,171}      # matched something else
APPROX = {4,6,16,17,48,105,121,148,153,155,163,193,194,213}            # street, area or likely match
for i in REJECT: P[i].update(lat=None, lon=None)
for i in APPROX: P[i]["approx"] = True
P[6]["check"] = "на карті це «Мімоза Бруклін Піца»"
P[16]["check"] = "на карті є «MONICA» на Європейській, імовірно вона"
P[48]["check"] = "мітка на Plac Solny 16, у нотатці Szajnochy 1-5"
P[163]["check"] = "на карті є «Vogel» на Bruno-Marek-Allee, імовірно він"
P[46].update({k: P[47][k] for k in ("lat","lon","address")}); P[46]["comment"] += ". branch"; del P[47]
P[103]["name"] = "Wydma Łącka (Ruchome piaski)"; P[103]["comment"] += "; " + P[104]["comment"]; del P[104]
for o in P.values(): o["comment"] = re.sub(r"\bнп\b\.?", "не перевіряла", o["comment"])
P[44]["status"] = "avoid"   # Poko Bakery: "не сподобалося"
keep = ("id","country","city","name","category","status","comment","info","address","check","lat","lon","approx")
out = [{k: o[k] for k in keep if o.get(k) not in (None, "")} for o in P.values()]
(d/"places.app.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), "utf-8")
miss = [o for o in out if "lat" not in o]
print(len(out), "total,", len(out)-len(miss), "on map,", sum("approx" in o for o in out), "approx")
print("; ".join(f'{o["city"]}: {o["name"]}' for o in miss))
