"""places.refined.json + manual review -> places.app.json (what the app loads)."""
import json, pathlib, re, sys
from about import ABOUT, INFO
sys.stdout.reconfigure(encoding="utf-8")
d = pathlib.Path(__file__).resolve().parent.parent / "data"
P = {o["id"]: o for o in json.loads((d/"places.refined.json").read_text("utf-8"))}
REJECT = {5,13,15,19,35,52,58,84,85,86,87,92,93,112,144,160,171,224}      # matched something else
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
# Addresses found on the web (Dec 2026) for places OpenStreetMap does not know by name: id: (lat, lon, address, info)
FOUND = {
 5:(50.44162,30.52127,"Басейна 1-3/2","секретний клуб у центрі"), 9:(50.45426,30.52093,"Михайлівська 21","With Love Coffee Space"),
 11:(50.45126,30.51168,"Рейтарська 15а",""), 13:(50.44992,30.51109,"Ярославів Вал 7","тепер називається Sense Hub, для клієнтів Sense Bank"),
 14:(50.43760,30.53014,"Мечникова 5","прихований бар"), 15:(46.44553,30.76653,"Французький бульвар 85/1","працює влітку"),
 19:(49.84148,24.03044,"площа Ринок 26, 4 поверх","тепер називається Sense Hub, для клієнтів Sense Bank"),
 24:(51.11035,17.02782,"Rzeźnicza 34","можливо, вже зачинено"), 32:(51.11095,17.03232,"Rynek 51",""), 35:(51.10934,17.02327,"Włodkowica 25","є ще Komuny Paryskiej 10 та інші точки"),
 52:(51.10834,17.03177,"Ofiar Oświęcimskich 19","кімната в Exit19.pl"), 55:(51.10945,17.03269,"Rynek, біля Pręgierz","звідси починається гра"),
 58:(51.14190,17.08215,"al. Poprzeczna 33","Młyn Sułkowice, щонеділі"), 65:(50.06339,19.93240,"Podwale 7",""), 66:(50.05158,19.95082,"Starowiślna 78",""),
 69:(51.24887,22.56862,"Grodzka 16",""), 84:(52.22390,21.01234,"Poznańska 7","схоже, зачинено"), 85:(52.22606,21.01118,"Poznańska 21","схоже, зачинено"),
 86:(52.22760,21.00426,"Aleje Jerozolimskie 65/79","у Warsaw Presidential Hotel (колишній Marriott)"), 87:(52.20840,21.02348,"Chocimska 7","зачинено з червня 2025, переїхали в Konstancin"),
 88:(52.16003,21.07318,"Klimczaka 17","Wilanów, вхід з al. Rzeczypospolitej"), 91:(52.23694,21.01849,"Świętokrzyska 3","схоже, зачинено"),
 92:(52.22923,20.98450,"Rondo Daszyńskiego 2","The Roof Sky Bar, 21 поверх Crowne Plaza"), 93:(52.22278,21.01049,"Piękna 49","The Nest; можливо, вже зачинено"),
 111:(50.08035,14.42224,"Jungmannova 11","напій підбирають за тестом Роршаха, краще бронювати"), 112:(48.12958,17.11890,"Lužná 17","кафе з альпаками, лише за бронюванням у вибрані дні"),
 134:(46.20355,6.15918,"Rue Henri-Blanvalet 23",""), 136:(46.21030,6.15054,"Quai du Mont-Blanc 19","у Fairmont Grand Hotel"), 144:(45.46830,9.19830,"Corso Venezia 15",""),
 160:(48.21362,16.36198,"Schottentor Passage 11",""), 167:(48.21312,16.38166,"Praterstraße 12","зимовий pop-up до кінця лютого 2027"),
 170:(48.23853,16.37730,"Dresdner Straße 38",""), 171:(48.19635,16.34315,"Mariahilfer Straße 115",""), 192:(48.21120,16.36455,"Herrengasse 21","власні парфуми за тестом особистості"),
}
for i, (lat, lon, address, info) in FOUND.items():
    P[i].update(lat=lat, lon=lon, address=address, info=info or P[i]["info"]); P[i].pop("approx", None)
for i in (15, 160): P[i]["approx"] = True
P[15]["check"] = "в Одесі кілька «Лагун», імовірно ця"
P[111].update(name="AnonymouS Shrink's Office", check="")
P[60]["info"] = "міст розібрали, його вже немає"
P[40].update(status="been", comment="свежая выпечка; сподобалося")   # said in chat
# Decided in chat, Dec 2026. The rows stay in places.psv because ids are row numbers.
P[21]["status"] = "no"
P[221].update(status="been", info="біля Hala Stulecia", check="")
P[153].update(lat=47.38263, lon=10.96431, check=""); P[153].pop("approx", None)
for o in P.values():
    if o["city"] in ("Genève", "Milano") and not o["status"]: o["status"] = "no"
for i in (15, 33, 24, 84, 85, 87, 91, 93): del P[i]   # Laguna Beach, Candy Bar; closed or probably closed
P[44]["comment"] = "не сподобалось, бо дорого як для такої сухої і несмачної випічки"
# Not confirmed as open in Dec 2026 (6, 7); asked to remove (98-101)
for i in (6, 7, 98, 99, 100, 101): del P[i]
for i in (16, 48, 163): P[i]["check"] = ""   # address confirmed on the web
P[182]["status"] = "been"
P[170].update(status="been", comment="дешево і смачно")
P[195].update(category="useful", check="")
P[168].update(status="been", comment="не сподобалось: не так уже й дешево, дуже людно й некомфортно, плюс далеко від мене. " + P[168]["comment"])
P[190]["check"] = "безкоштовний четвер відомий лише зі скриншота"
for i, t in INFO.items(): P[i]["info"] = t
for i, o in P.items():
    o["about"] = ABOUT.get(i, "")
    o["status"] = {"want": "soon", "no": "soon", "avoid": "been"}.get(o["status"], o["status"])
    o["category"] = {"club": "bar", "other": "useful"}.get(o["category"], o["category"])
keep = ("id","country","city","name","category","status","about","comment","info","address","check","lat","lon","approx")
out = [{k: o[k] for k in keep if o.get(k) not in (None, "")} for o in P.values()]
(d/"places.app.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), "utf-8")
miss = [o for o in out if "lat" not in o]
print(len(out), "total,", len(out)-len(miss), "on map,", sum("approx" in o for o in out), "approx")
print("; ".join(f'{o["city"]}: {o["name"]}' for o in miss))
