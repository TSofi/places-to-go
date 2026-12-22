"""places.psv -> places.json. Sends only names, addresses and cities to Nominatim."""
import csv, json, math, pathlib, sys, time, urllib.parse, urllib.request
root = pathlib.Path(__file__).resolve().parent.parent
cache_f = root / "data" / "geocache.json"
cache = json.loads(cache_f.read_text("utf-8")) if cache_f.exists() else {}
ISO = {"Україна":"ua","Польща":"pl","Чехія":"cz","Словаччина":"sk","Німеччина":"de","Болгарія":"bg","Франція":"fr",
       "Угорщина":"hu","Швейцарія":"ch","Італія":"it","Греція":"gr","Ісландія":"is","Австрія":"at"}

def ask(q, cc):
    key = f"{cc}:{q}"
    if key not in cache:
        url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
            {"q": q, "countrycodes": cc, "format": "jsonv2", "limit": 3, "accept-language": "uk,en"})
        req = urllib.request.Request(url, headers={"User-Agent": "places-to-go-import/1.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            cache[key] = [{k: x.get(k) for k in ("lat","lon","display_name","category","type")} for x in json.load(r)]
        cache_f.write_text(json.dumps(cache, ensure_ascii=False, indent=1), "utf-8")
        time.sleep(1.1)
    return cache[key]

def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 12742 * math.asin(math.sqrt(h))

pt = lambda x: (float(x["lat"]), float(x["lon"]))
rows = list(csv.DictReader(open(root/"data"/"places.psv", encoding="utf-8"), delimiter="|", quoting=csv.QUOTE_NONE))
bad = [r["name"] for r in rows if None in r or None in r.values() or r["country"] not in ISO]
if bad: sys.exit(f"broken rows: {bad}")
out = []
for i, r in enumerate(rows):
    cc = ISO[r["country"]]
    c = ask(r["city"], cc)
    centre = pt(c[0]) if c else None
    hit, how = None, "none"
    if r["status"] != "avoid":
        for q, label in ((f'{r["name"]}, {r["city"]}', "name"), (f'{r["address"]}, {r["city"]}' if r["address"] else "", "address")):
            near = [x for x in (ask(q, cc) if q else []) if centre and km(pt(x), centre) < 40]
            if near:
                hit, how = near[0], label
                break
    out.append({"id": i+1, **r, "lat": pt(hit)[0] if hit else None, "lon": pt(hit)[1] if hit else None,
                "located": how, "matched": hit["display_name"] if hit else "", "kind": f'{hit["category"]}/{hit["type"]}' if hit else ""})
(root/"data"/"places.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), "utf-8")
sys.stdout.reconfigure(encoding="utf-8")
print(len(out), "places,", sum(o["lat"] is not None for o in out), "located")
for o in out: print(o["id"], o["city"], "|", o["name"], "|", o["located"], "|", o["kind"], "|", o["matched"][:90])
