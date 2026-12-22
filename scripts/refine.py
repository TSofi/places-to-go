"""Second pass: hand-checked queries for places the first pass missed or got wrong. ~1 request/second."""
import json, pathlib, re, sys
src = pathlib.Path(__file__).with_name("geocode.py").read_text("utf-8")
exec(src.split("rows = list(")[0].replace("__file__", repr(str(pathlib.Path(__file__).resolve()))))
sys.stdout.reconfigure(encoding="utf-8")
A = {  # id: queries to try in order; [] = first-pass match was wrong and there is nothing better
 5:["Kvartira 54, Київ"], 6:["Mimosa Brooklyn, Київ","Mimosa, Київ"], 9:["With Love, Kyiv"], 11:["Burger Niша, Київ","Бургерніша, Київ"],
 13:["A-HUB, Київ"], 14:["Sinners, Київ"], 15:["Laguna, Одеса"], 16:["Monika, Одеса"], 19:["A-HUB, Львів"], 21:["Grace, Kryvyi Rih"],
 24:["Bento Cake, Wrocław"], 26:["Czarna Magia, Wrocław"], 32:["Bubble Love, Wrocław"], 33:["Candy, Wrocław"], 35:["Krasnolód lody, Wrocław"],
 44:["Poko, Wrocław"], 52:["Wehikuł, Wrocław"], 58:["Młyn targowisko, Wrocław","Targowisko, Wrocław"], 60:["most wiszący, Widawa, Wrocław"],
 61:["Klasztor Sióstr Szkolnych de Notre Dame, Wrocław","św. Marcina 12, Wrocław"], 65:["TAG, Kraków"], 66:["Dobro, Kraków"], 69:["QueenMama, Lublin"],
 80:["Piwna 40, Warszawa"], 84:["Lulu, Warszawa"], 85:["Paloma, Warszawa"], 86:["Floor No. 2, Warszawa","Warsaw Marriott Hotel"], 87:["Różana, Warszawa"],
 88:["J Restauracja, Warszawa"], 91:["SLA Bar, Warszawa"], 92:["Roof, Warszawa"], 93:["Nest, Warszawa"], 103:["Wydma Łącka","Góra Łącka"], 104:["Wydma Czołpińska","Góra Łącka"],
 105:["57-540 Lądek-Zdrój"], 108:["Szczeliniec Wielki"], 112:["Alpaca, Bratislava","Alpaka, Bratislava"], 118:["Слънчев бряг"], 119:["Petit Palais, Paris"],
 134:["Inda-Bar, Genève"], 136:["Lou, Genève"], 139:["Luini, Milano"], 141:["La Romana, Milano"], 143:["Venchi, Milano"], 144:["Martini, Milano","Corso Venezia 15, Milano"],
 148:["33018 Tarvisio"], 150:["Sky Lagoon","Sky Lagoon, Kópavogur"], 151:["Drachensee"], 153:["Ehrwalder Alm"], 160:["Taki Sushi, Wien"], 161:["Hauptbücherei, Wien"],
 162:["Universitätsbibliothek TU Wien","Resselgasse 4, Wien"], 163:["Vogel, Wien","Vogelkaffee, Wien"], 167:["Broff, Yppenplatz, Wien"], 170:["Noodlehaus, Wien"],
 177:["Leo Würstelstand, Wien","Würstelstand Leo, Wien"], 178:["Trzesniewski, Dorotheergasse, Wien"], 180:["Liliputbahn, Wien"], 189:["Karlsplatz 8, Wien"], 192:["Cosmotheca","Kosmotheca, Wien"],
 193:["Arsenal Objekt 19A, Wien","Arsenal Objekt 19, Wien"], 194:["Dritte Mann Tour, Wien","Girardipark, Wien"], 196:["Schönbrunnerbad, Wien"], 206:["Sisi Museum, Wien"],
 208:["Ferstelpassage, Wien","Palais Ferstel, Wien"], 212:["Onyx, Wien","DO & CO Hotel, Wien"], 213:["Krapfenwaldgasse, Wien"], 219:["Lavanta, Wien"],
}
data = json.loads((root/"data"/"places.json").read_text("utf-8"))
for o in data:
    if o["id"] not in A: continue
    o.update(lat=None, lon=None, located="none", matched="", kind="")
    c = ask(o["city"], ISO[o["country"]]); centre = pt(c[0])
    for q in A[o["id"]]:
        near = [x for x in ask(q, ISO[o["country"]]) if km(pt(x), centre) < 40]
        if near:
            x = near[0]; o["lat"], o["lon"] = pt(x)
            o.update(located="refined", matched=x["display_name"], kind=f'{x["category"]}/{x["type"]}'); break
    print(o["id"], o["name"], "|", o["kind"], "|", o["matched"][:100], flush=True)
(root/"data"/"places.refined.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), "utf-8")
