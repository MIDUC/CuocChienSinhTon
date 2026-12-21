"""Xuất bảng GameQue_QuyTac_Gene.xlsx thành file cấu hình JSON trong config/.

Chạy: python3 tools/xuat_cau_hinh.py [đường_dẫn_xlsx]
Cần: pip install openpyxl
"""
import json, re, sys, pathlib
from openpyxl import load_workbook

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "design" / "GameQue_QuyTac_Gene.xlsx"
OUT = ROOT / "config"

def rows(ws):
    it = ws.iter_rows(values_only=True)
    head = next(it)
    for r in it:
        if r and r[0] not in (None, ""):
            yield dict(zip(head, r))

def stats_of(s):
    """'HP+10, ATK-0.5' -> {'HP': 10, 'ATK': -0.5}"""
    out = {}
    if not s or s == "—":
        return out
    for k, v in re.findall(r"([A-Z]+)([+-][\d.]+)", s):
        out[k] = out.get(k, 0) + float(v)
    return out

def none_if_dash(v):
    return None if v in (None, "", "—") else v

wb = load_workbook(SRC, read_only=True)

stats = []
for r in rows(wb["Chỉ số"]):
    if not isinstance(r["Vị trí"], int):
        continue
    lo_hi = [float(x.replace(",", ".")) for x in str(r["Gốc loài (ngẫu nhiên khi tạo loài)"]).split("–")]
    stats.append({
        "index": r["Vị trí"], "key": r["Mã"], "name": r["Tên"], "floor": float(r["Sàn (min)"]),
        "speciesBase": [lo_hi[0], lo_hi[-1]], "canBeZero": r["Được = 0?"] == "Có", "desc": r["Ý nghĩa"],
    })
assert [s["index"] for s in stats] == list(range(len(stats)))

genes = []
for r in rows(wb["Gene"]):
    code = r["Mã"]
    assert re.fullmatch(r"[A-Z]{2}\d{3}", code), code
    genes.append({
        "code": code, "name": r["Tên"], "group": r["Nhóm"], "kind": r["Loại"], "rarity": r["Độ hiếm"],
        "role": r["Vai trò / cách nhận"], "base": stats_of(r["Chỉ số gốc (+/-)"]),
        "perLevel": stats_of(r["Tăng mỗi cấp (+/-)"]), "prereq": none_if_dash(r["Điều kiện tiên quyết"]),
        "cost": none_if_dash(r["Xung đột / cái giá"]), "interact": none_if_dash(r["Tương tác"]),
        "heritable": r["Di truyền được"], "desc": r["Mô tả"],
    })
assert len({g["code"] for g in genes}) == len(genes)

# ---- trường có cấu trúc cho mô phỏng ----
by_name = {g["name"]: g for g in genes}
for g in genes:
    m = re.search(r"\(Bậc (\d+)/\d+ của dòng (.+?)\.\)", g["desc"])
    g["line"] = by_name[m.group(2)]["code"] if m else g["code"]
    g["tier"] = int(m.group(1)) if m else 1
for g in genes:
    # "A, B" = cần đủ; "A hoặc B" = cần một trong các gene
    g["requires"] = [[by_name[n]["code"] for n in part.split(" hoặc ")]
                     for part in re.split(r", | và ", g["prereq"])] if g["prereq"] else []
    conf = set()
    for m in re.findall(r"Xung đột(?: với)? ([^;.]+)", g["interact"] or ""):
        m = m.strip()
        if m.startswith("nhóm "):  # cả dòng
            line = by_name[m[5:]]["code"]
            conf |= {x["code"] for x in genes if x["line"] == line}
        elif m in by_name:
            conf.add(by_name[m]["code"])
        elif m == "mọi gene tăng sinh sản":
            conf.update(x["code"] for x in genes if x["base"].get("FER", 0) > 0
                        or x["perLevel"].get("FER", 0) > 0)
        elif m == "mọi gene phép":
            conf.update(x["code"] for x in genes if x["group"] == "Tâm linh - phép thuật")
        else:
            raise ValueError(f"{g['code']}: không hiểu xung đột {m!r}")
    conf.discard(g["code"])
    g["conflicts"] = sorted(conf)
for g in genes:  # xung đột là hai chiều
    for c in g["conflicts"]:
        o = next(x for x in genes if x["code"] == c)
        if g["code"] not in o["conflicts"]:
            o["conflicts"] = sorted(o["conflicts"] + [g["code"]])
for g in genes:
    g["milestone"] = None

sys.path.insert(0, str(SRC.parent / "nguon"))
import extra  # noqa: E402
for code, (counter, at) in extra.MILESTONES.items():
    next(x for x in genes if x["code"] == code)["milestone"] = {"counter": counter, "at": at}
sim = {
    "resources": [k for k, _ in extra.RESOURCES],
    "diets": {c: [{"source": s, "eff": e} for s, e in v] for c, v in extra.DIETS.items()},
    "terrains": [{"code": r["Mã"], "name": r["Tên"], "capacity": r["Sức chứa (Σ SIZ)"],
                  "heat": r["Nhiệt"], "humid": r["Ẩm"], "light": r["Sáng"], "special": r["Đặc biệt"] or "",
                  "adapt": (r["Gene thích nghi"] or "").split(),
                  "resources": {k: {"max": int(m), "regen": int(v)} for k, m, v in
                                re.findall(r"([A-Z]+) (\d+)/(\d+)", r["Tài nguyên (tối đa / hồi mỗi nhịp)"] or "")}}
                 for r in rows(wb["Loại ô"])],
    "slots": [{"name": n, "codes": codes} for n, codes in extra.SLOTS],
    "flight": extra.FLIGHT,
    "attacks": [{"id": i, "name": n, "genes": g.split(), "mode": m, "reach": r, "power": pw, "dmg": d, "hands": h, "targets": t,
                 "effect": ({"kind": e[0], "chance": e[1], "turns": e[2]} if e else None)}
                for i, n, g, m, r, pw, d, h, t, e in extra.ATTACKS],
    "thorns": extra.THORNS,
    "poisonSkin": extra.POISON_SKIN,
    "mountPlans": extra.MOUNT_PLANS,
}

def parse_stats(t):
    return {k: float(v) for k, v in re.findall(r"([A-Z]+)([+-][\d.]+)", t or "")}
equipment = {
    "slots": [{"id": i, "name": n} for i, n in extra.EQUIP_SLOTS],
    "levelByRarity": extra.EQUIP_LEVEL,
    "breakChance": extra.EQUIP_BREAK,
    "kinds": [{"id": i, "name": n} for i, n in extra.WEAPON_KINDS],
    "items": [{"code": c, "name": n, "slot": sl, "rarity": r, "kind": extra.WEAPON_KIND.get(c), "flat": parse_stats(f), "pct": parse_stats(p), "attack": a or None, "look": d,
               "needs": ("hands" if nd == "tay" else "legs" if nd == "chan" else nd.split() if nd else None)}
              for c, n, sl, r, f, p, a, d, nd in extra.EQUIPMENT],
}
buildings = [{"code": r["Mã"], "name": r["Tên"], "effect": r["Tác dụng (đề xuất)"], "risk": none_if_dash(r["Rủi ro / cái giá"]),
              "source": r["Nguồn"], "status": r["Trạng thái"], "tier": r["Hạng"]} for r in rows(wb["Công trình"])]
gacha = [{"ticket": r["Vé"], "price": r["Giá (Điểm Tín Ngưỡng)"], "item": r["Vật phẩm"], "category": r["Nhóm"],
          "rate": float(str(r["Tỉ lệ đề xuất"]).rstrip("%")) / 100, "note": none_if_dash(r["Ghi chú"])}
         for r in rows(wb["Bể quay"])]

OUT.mkdir(exist_ok=True)
gene_codes = {g["code"] for g in genes}
materials = []
material_codes = set()
for row in rows(wb["Vật liệu"]):
    code = row["Mã"]
    if not re.fullmatch(r"VL[0-9]{3}", code) or code in material_codes:
        raise ValueError(f"Mã vật liệu sai hoặc trùng: {code}")
    sources = ([g["code"] for g in genes if g["code"].startswith("HY") and g["rarity"] == "Huyền thoại"]
               if row["Gene"] == "HY*" else row["Gene"].split())
    if not sources or not gene_codes.issuperset(sources):
        raise ValueError(f"Gene không hợp lệ cho {code}: {set(sources) - gene_codes}")
    material_codes.add(code)
    materials.append(dict(code=code, name=row["Tên"], desc=row["Mô tả ngắn"], genes=sources))

def parse_recipes(records, items, allowed):
    recipes = {}
    for row in records:
        item = row["Mã trang bị"]
        if item not in items:
            raise ValueError(f"Trang bị không tồn tại: {item}")
        if item in recipes:
            raise ValueError(f"Trùng công thức: {item}")
        parts = (row["Nguyên liệu"] or "").split()
        if not parts or len(parts) % 2:
            raise ValueError(f"Thiếu số lượng nguyên liệu cho {item}")
        cost = {}
        for code, qty in zip(parts[::2], parts[1::2]):
            if code not in allowed or code in cost:
                raise ValueError(f"Nguyên liệu sai hoặc trùng cho {item}: {code}")
            if not qty.isdecimal() or int(qty) <= 0:
                raise ValueError(f"Số lượng không hợp lệ cho {item}: {qty}")
            cost[code] = int(qty)
        faith = row["Tín ngưỡng"]
        if faith != extra.CRAFT_FAITH[items[item]]:
            raise ValueError(f"Sai tín ngưỡng cho {item}")
        recipes[item] = dict(item=item, cost=cost, faith=faith)
    if items.keys() - recipes.keys():
        raise ValueError(f"Trang bị thiếu công thức: {items.keys() - recipes.keys()}")
    return list(recipes.values())


recipes = parse_recipes(rows(wb["Công thức rèn"]), {e[0]: e[3] for e in extra.EQUIPMENT},
                        material_codes | {"WOOD", "STONE"})
crafting = {"materials": materials, "recipes": recipes}
# ---- T34: nguyên tố theo bộ phận + khung thân cho bộ chọn hình (resolveParts) ----
home_code = {n: c for c, n in extra.ELEMENT_HOMES}
el_rows = list(rows(wb["Nguyên tố"]))
el_code = {r["Tên"]: r["Mã"] for r in el_rows}
gene_el = {}
for r in rows(wb["Gene"]):
    if r.get("Nguyên tố") not in (None, "", "—"):
        gene_el[r["Mã"]] = {"element": el_code[r["Nguyên tố"]], "home": home_code[r["Bộ phận nhà"]]}
elements = {
    "elements": [{"code": r["Mã"], "name": r["Tên"], "base": r["Màu nền"], "accent": r["Màu nhấn"], "glow": r["Phát sáng"], "fx": r["fx trên bộ phận"]}
                 for r in el_rows if r["Màu nền"]],
    "genes": gene_el,
    "fallback": extra.ELEMENT_FALLBACK,
    "wholeBody": [by_name[n]["code"] for n in extra.WHOLE_BODY_ELEMENT],
    "clash": [["fire", "water"], ["fire", "ice"]],
    "maxPerCreature": 3,
}
chassis = {
    "plans": [{"plan": c, "chassis": k, "name": n, "fore": f or None, "hind": h or None, "variant": v or None, "maxHeads": m, "neck": nk}
              for c, k, n, f, h, v, m, nk in extra.CHASSIS],
    "bans": [{"part": p, "chassis": k, "variant": v or None} for p, k, v in extra.PART_BANS],
    "neckFan": [{"heads": n, "segments": sg, "subHeadPct": c, "spread": a, "rows": r} for n, sg, c, a, r in extra.NECK_FAN],
    "headCount": {by_name[n]["code"]: v for n, v in extra.HEAD_COUNT.items()},
    "colorMutation": {by_name[n]["code"]: v for n, v in extra.COLOR_MUTATION.items()},
}
for name, data in [("elements", elements), ("chassis", chassis), ("crafting", crafting), ("stats", stats), ("genes", genes), ("buildings", buildings), ("gacha", gacha), ("sim", sim), ("equipment", equipment)]:
    (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    print(f"config/{name}.json: {len(data)}")
