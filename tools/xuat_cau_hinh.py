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

buildings = [{"code": r["Mã"], "name": r["Tên"], "effect": r["Tác dụng (đề xuất)"], "risk": none_if_dash(r["Rủi ro / cái giá"]),
              "source": r["Nguồn"], "status": r["Trạng thái"]} for r in rows(wb["Công trình"])]
gacha = [{"ticket": r["Vé"], "price": r["Giá (Điểm Tín Ngưỡng)"], "item": r["Vật phẩm"], "category": r["Nhóm"],
          "rate": float(str(r["Tỉ lệ đề xuất"]).rstrip("%")) / 100, "note": none_if_dash(r["Ghi chú"])}
         for r in rows(wb["Bể quay"])]

OUT.mkdir(exist_ok=True)
for name, data in [("stats", stats), ("genes", genes), ("buildings", buildings), ("gacha", gacha)]:
    (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    print(f"config/{name}.json: {len(data)}")
