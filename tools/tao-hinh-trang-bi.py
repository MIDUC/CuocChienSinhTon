"""Sinh hình vũ khí (cầm tay và móng gắn chân) vào design/hinh-anh/trang-bi.json.

Chạy: python3 tools/tao-hinh-trang-bi.py  rồi  pnpm hinh
Chỉ ghi đè các mã định nghĩa ở đây; giáp, mũ, bùa, yên, bọc sừng, nanh… giữ nguyên trong file.

Hệ tọa độ món cầm tay: gốc ở bàn tay (handL), trục a dọc theo vũ khí (dương = về phía mũi),
trục b vuông góc (dương = cạnh lưỡi, phía trước). Mỗi dáng cầm có một góc nghiêng (độ, 0 = thẳng đứng,
dương = ngả về phía mặt), đổi sang tọa độ khớp bằng hàm W.
"""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILE = ROOT / "design" / "hinh-anh" / "trang-bi.json"

# góc của từng dáng cầm (khớp GRIP_POSE trong apps/client/src/render/rig.ts)
ANGLE = {"ready": 35, "spear": 40, "shoulder": -62, "staff": 0}
INK = "#2b2b2b"
WOOD, DARKWOOD, STEEL, IRON, GOLD = "#7a5230", "#4a2e18", "#c9d1d9", "#6f747a", "#e0b030"


def W(deg, pts):
    """[(a, b), …] → [x, y, …] theo góc deg."""
    t = math.radians(deg)
    d, n = (math.sin(t), -math.cos(t)), (math.cos(t), math.sin(t))
    out = []
    for a, b in pts:
        out += [round(a * d[0] + b * n[0], 1), round(a * d[1] + b * n[1], 1)]
    return out


def line(g, a0, a1, b=0):
    return {"t": "line", "p": W(g, [(a0, b), (a1, b)])}


def poly(g, pts, closed=True):
    s = {"t": "poly", "p": W(g, pts)}
    if closed:
        s["closed"] = True
    return s


def circ(g, a, b, r):
    x, y = W(g, [(a, b)])
    return {"t": "circle", "c": [x, y], "r": r}


def part(pid, stroke, fill, width, shapes, layer="front", far=False, anchor="handL"):
    p = {"id": pid, "anchor": anchor, "layer": layer, "follow": True, "stroke": stroke, "fill": fill, "width": width, "shapes": shapes}
    if far:
        p["far"] = True
    return p


# dáng nghỉ của giáo: chống cán xuống đất (xoay -40° thành dựng đứng) hoặc cầm xuôi tay, mũi chúi xuống
PLANT = {"grip": "plant", "turn": -40, "plant": True}
TRAIL = {"grip": "none", "turn": 80}


def item(code, grip, parts, note, fx=None, rest=None):
    e = {"code": code, "pose": {"grip": grip}, "parts": parts, "note": note}
    if rest:
        e["pose"]["rest"] = rest
    if fx:
        e["fx"] = fx
    return e


def hilt(g, color=DARKWOOD):
    """Chuôi + chắn tay của kiếm/đao."""
    return part("chuoi", color, "none", 85, [line(g, -4, 0.5), line(g, 0.8, 0.8, 0) | {"p": W(g, [(0.8, -3.2), (0.8, 3.2)])}])


# ---------- kiếm ----------
def sword_straight(code, fill, length, note, fx=None, width=1.7):
    g = ANGLE["ready"]
    blade = [(1.2, -width), (length, -width), (length + 3, 0), (length, width), (1.2, width)]
    return item(code, "ready", [part("luoi", INK, fill, 70, [poly(g, blade), line(g, 2, length - 1)], far=True), hilt(g)], note, fx)


def saber():
    g = ANGLE["ready"]
    k, L = 0.018, 21
    spine = [(a, -1.2 - k * a * a) for a in range(1, L + 1, 2)]
    edge = [(a, -1.2 - k * a * a + 1.6 + 1.6 * a / L) for a in range(L - 1, 0, -2)]
    tip = [(L + 1.5, -1.2 - k * (L + 1.5) ** 2 + 0.5)]
    return item("TB100", "ready", [part("luoi", INK, "#d6dde4", 70, [poly(g, spine + tip + edge)], far=True), hilt(g, "#8a1f1f")],
                "Đao cong: lưỡi cong ra sau, bản rộng dần về mũi.")


def broadsword():
    g = ANGLE["ready"]
    w, L = 3.2, 17
    blade = [(1.2, -w), (L, -w), (L + 2.5, -1.2), (L + 2.5, 1.2), (L, w), (1.2, w)]
    return item("TB101", "ready", [part("luoi", INK, "#b8c0c8", 75, [poly(g, blade), line(g, 2.5, L - 1)], far=True),
                                   part("chuoi", "#3a2a1a", "none", 110, [line(g, -4.5, 0.5), {"t": "line", "p": W(g, [(0.8, -4.8), (0.8, 4.8)])}])],
                "Kiếm rộng: lưỡi bản to, mũi vát, chắn tay dài.")


def serrated():
    g = ANGLE["ready"]
    L = 19
    back = [(1.2, -1.6), (L, -1.6), (L + 3, 0)]
    teeth = []
    a = L
    while a > 2:
        teeth += [(a, 2.6), (a - 1, 1.5)]
        a -= 2
    return item("TB102", "ready", [part("luoi", INK, "#aeb6bd", 70, [poly(g, back + teeth + [(1.2, 1.5)])], far=True), hilt(g, "#5a1010")],
                "Kiếm răng cưa: sống thẳng, cạnh trước răng cưa.")


# ---------- rìu, gậy ----------
def axe_stone():
    g = ANGLE["ready"]
    return item("TB002", "ready", [
        part("can", WOOD, "none", 95, [line(g, -5, 17)], far=True),
        part("luoi", INK, "#8d8a85", 70, [poly(g, [(11, 0.5), (16, 0.5), (18, 6.5), (14, 7.5), (10, 6)])]),
        part("day", "#c8b06a", "none", 50, [line(g, 12, 15, 0.8)])], "Rìu đá buộc dây, giơ chếch lên.")


def axe_double():
    g = ANGLE["ready"]
    def wing(s):
        return [(12.5, 0.8 * s), (10, 4 * s), (9, 7.5 * s), (13.5, 6 * s), (18, 7.5 * s), (17, 4 * s), (14.5, 0.8 * s)]
    return item("TB103", "ready", [
        part("can", DARKWOOD, "none", 100, [line(g, -6, 20)], far=True),
        part("luoi", INK, "#aab2ba", 70, [poly(g, wing(1)), poly(g, wing(-1))]),
        part("dai", INK, GOLD, 55, [poly(g, [(12, -1), (15, -1), (15, 1), (12, 1)])])], "Rìu chiến hai lưỡi trăng khuyết, cán dài.")


def club():
    g = ANGLE["ready"]
    return item("TB001", "ready", [part("gay", INK, "#8a5c34", 60, [poly(g, [(-5, -1), (16, -2.2), (19, -1.6), (19.5, 0), (19, 1.8), (16, 2.4), (-5, 1)])], far=True),
                                   part("mau", "#5a3a1a", "none", 50, [line(g, 6, 8, -0.3), line(g, 12, 13.5, 0.6)])], "Gậy gỗ, đầu to dần.")


def spiked_club():
    g = ANGLE["ready"]
    body = [(-5, -1.2), (12, -2.8), (18, -3.4), (20.5, 0), (18, 3.4), (12, 2.8), (-5, 1.2)]
    spikes = []
    for a, s in [(13, 1), (16, 1), (19, 1), (14.5, -1), (17.5, -1)]:
        bb = 3.0 + (a - 12) * 0.08
        spikes.append(poly(g, [(a - 0.8, bb * s), (a, (bb + 2.4) * s), (a + 0.8, bb * s)]))
    spikes.append(poly(g, [(20.3, -0.8), (22.8, 0), (20.3, 0.8)]))
    return item("TB111", "ready", [part("gay", INK, "#6b4526", 60, [poly(g, body)], far=True), part("dinh", INK, "#c9d1d9", 50, spikes)],
                "Gậy gai: đầu gậy đóng đinh sắt.")


# ---------- giáo (cầm chéo, hai tay, dài) ----------
def shaft(g, color=WOOD, w=85, a0=-46, a1=38):
    return part("can", color, "none", w, [line(g, a0, a1)], far=True)


def spear():
    g = ANGLE["spear"]
    tip = [(37, -1.6), (42, -1.9), (48, 0), (42, 1.9), (37, 1.6)]
    return item("TB003", "spear", [shaft(g, "#c8b06a"),
                                   part("mui", INK, "#d8d8d8", 70, [poly(g, tip), line(g, 38, 46)]),
                                   part("buoc", "#7a5230", "none", 60, [line(g, 35, 37.5)])],
                "Giáo tre dài hơn người. Đánh: hai tay cầm chéo, đuôi thấp sau lưng, mũi cao phía trước. Nghỉ: chống cán xuống đất.", rest=PLANT)


def pike():
    g = ANGLE["spear"]
    tip = [(38, -1.4), (44, -1.6), (51, 0), (44, 1.6), (38, 1.4)]
    tx, ty = W(g, [(37, 0)])
    tassel = [{"t": "line", "p": [tx, ty, tx + dx, ty + 5.5]} for dx in (-1.6, 0, 1.6)]
    return item("TB104", "spear", [shaft(g, DARKWOOD, 90, -46, 38),
                                   part("mui", INK, STEEL, 70, [poly(g, tip), line(g, 39, 49)]),
                                   part("tua", "#c0262c", "none", 75, tassel)],
                "Thương sắt: cán gỗ sẫm, mũi sắt dài, tua đỏ dưới mũi. Nghỉ: cầm xuôi tay, mũi chúi xuống đất.", rest=TRAIL)


def trident():
    g = ANGLE["spear"]
    prongs = [poly(g, [(37.5, -4), (44, -4), (46, -4.2), (44, -3)], False),
              poly(g, [(37.5, 4), (44, 4), (46, 4.2), (44, 3)], False)]
    mid = poly(g, [(37, -1), (45, -1), (49, 0), (45, 1), (37, 1)])
    return item("TB105", "spear", [shaft(g, "#5c4632", 85, -46, 37),
                                   part("chac", INK, "#9aa3ab", 90, [line(g, 37, 37) | {"p": W(g, [(37.5, -4.5), (37.5, 4.5)])}] + prongs, far=False),
                                   part("mui", INK, "#c9d1d9", 70, [mid])],
                "Đinh ba: ba mũi nhọn, hai mũi bên có ngạnh. Nghỉ: chống cán xuống đất.", rest=PLANT)


def halberd():
    g = ANGLE["spear"]
    tip = [(37, -1.4), (42, -1.7), (49, 0), (42, 1.7), (37, 1.4)]
    moon = [(34, 1.2), (31, 5), (32, 8.5), (35.5, 6.5), (39, 8.5), (40, 5), (37, 1.2)]
    return item("TB106", "spear", [shaft(g, "#3a2a1a", 95, -47, 38),
                                   part("mui", INK, "#d6dde4", 70, [poly(g, tip), poly(g, moon)]),
                                   part("tua", "#c0262c", "none", 60, [line(g, 33, 35.5, -1.2)])],
                "Kích: mũi giáo kèm lưỡi trăng khuyết một bên. Nghỉ: chống cán xuống đất.", rest=PLANT)


# ---------- cung, nỏ (giữ góc dọc, tay xa kéo dây) ----------
def bow(code, half, color, note, recurve=False, w=95):
    if recurve:
        pts = [(2.5, -half - 1.5), (0.5, -half + 1), (3, -half * 0.6), (4.5, -half * 0.2), (4.6, 0),
               (4.5, half * 0.2), (3, half * 0.6), (0.5, half - 1), (2.5, half + 1.5)]
        body = {"t": "poly", "p": [v for p in pts for v in p]}
        nock = (0.7, half - 1)
    else:
        body = {"t": "curve", "p": [0, -half, 8 + half * 0.1, 0, 0, half]}
        nock = (0, half)
    sx = -10
    string = [{"t": "line", "p": [nock[0], -nock[1], sx, -2]}, {"t": "line", "p": [sx, -2, nock[0], nock[1]]}]
    arrow = [{"t": "line", "p": [sx, -2, 9, -2]}, {"t": "poly", "p": [9, -3.2, 11.5, -2, 9, -0.8], "closed": True}]
    parts = [{"id": "cung", "anchor": "handL", "layer": "front", "follow": True, "stroke": color, "fill": "none", "width": w, "shapes": [body], "far": True},
             {"id": "day", "anchor": "handL", "layer": "front", "follow": True, "stroke": "#e8e0c8", "fill": "none", "width": 35, "shapes": string},
             {"id": "ten", "anchor": "handL", "layer": "front", "follow": True, "stroke": INK, "fill": "#8d8a85", "width": 45, "shapes": arrow}]
    if recurve:
        parts.append({"id": "quan", "anchor": "handL", "layer": "front", "follow": True, "stroke": "#c8b06a", "fill": "none", "width": 110,
                      "shapes": [{"t": "line", "p": [4.6, -2, 4.6, 2]}]})
    return item(code, "bow", parts, note)


def repeater():
    parts = [{"id": "bang", "anchor": "handL", "layer": "front", "follow": True, "stroke": "#5a3a1a", "fill": "none", "width": 110, "shapes": [{"t": "line", "p": [-9, 1, 8, -1]}], "far": True},
             {"id": "cung", "anchor": "handL", "layer": "front", "follow": True, "stroke": "#3a3a3a", "fill": "none", "width": 70,
              "shapes": [{"t": "curve", "p": [7, -7, 10, -1, 7, 5]}, {"t": "line", "p": [7, -7, 3, -1]}, {"t": "line", "p": [3, -1, 7, 5]}]},
             {"id": "hop", "anchor": "handL", "layer": "front", "follow": True, "stroke": INK, "fill": "#7a5230", "width": 60,
              "shapes": [{"t": "poly", "p": [-3, -1, 4, -1.8, 4, -7, -3, -6.2], "closed": True}, {"t": "line", "p": [-1, -6.4, 2, -6.8]}]},
             {"id": "can_gat", "anchor": "handL", "layer": "front", "follow": True, "stroke": "#3a3a3a", "fill": "none", "width": 70,
              "shapes": [{"t": "line", "p": [-2.5, -6.2, -8, -10]}]}]
    return item("TB113", "crossbow", parts, "Nỏ liên châu: hộp tên trên lưng nỏ, cần gạt nạp tên.")


# ---------- búa, chùy (vác vai) ----------
def mace():
    g = ANGLE["shoulder"]
    spikes = []
    for k in range(8):
        t = k * math.pi / 4
        spikes.append((26 + 6.8 * math.cos(t), 6.8 * math.sin(t)))
    return item("TB109", "shoulder", [
        part("can", "#5a3a1a", "none", 95, [line(g, -3, 10)]),
        part("can_sau", "#5a3a1a", "none", 95, [line(g, 10, 21)], layer="back"),
        part("qua", INK, "#6f747a", 70, [circ(g, 26, 0, 4.6)], layer="back", far=True),
        part("gai", INK, "#c9d1d9", 55, [poly(g, [(26 + 4.2 * math.cos(k * math.pi / 4 + 0.35), 4.2 * math.sin(k * math.pi / 4 + 0.35)),
                                                  spikes[k],
                                                  (26 + 4.2 * math.cos(k * math.pi / 4 - 0.35), 4.2 * math.sin(k * math.pi / 4 - 0.35))]) for k in range(8)], layer="back")],
        "Chùy gai vác vai, quả chùy sau lưng.")


def thunder():
    g = ANGLE["shoulder"]
    head = [(19, -7), (28, -7), (28, 7), (19, 7)]
    return item("TB110", "shoulder", [
        part("can", "#3a2a1a", "none", 105, [line(g, -3, 10)]),
        part("dau", INK, "#8a96a3", 75, [poly(g, head), line(g, 10, 19)], layer="back", far=True),
        part("vien", GOLD, "none", 80, [line(g, 20.8, 20.8) | {"p": W(g, [(20.8, -7), (20.8, 7)])},
                                         line(g, 26.2, 26.2) | {"p": W(g, [(26.2, -7), (26.2, 7)])}], layer="back"),
        part("set", "#9fe8ff", "none", 55, [poly(g, [(29.5, -3), (32.5, -1), (30.5, 1), (34, 3.5)], False),
                                             poly(g, [(23, -8.5), (24.5, -11.5), (22.5, -12.5), (24, -15.5)], False)], layer="back")],
        "Búa thần sấm: đầu vuông viền vàng, tia sét quanh đầu búa.",
        [{"kind": "glow", "color": "#7fd8ff", "at": "back", "size": 7}])


# ---------- trượng ----------
def bone_staff():
    g = ANGLE["staff"]
    return item("TB112", "staff", [
        part("truong", "#e8dcc0", "none", 90, [line(g, -36, 26)], far=True),
        part("dot", INK, "#e8dcc0", 55, [circ(g, -6, 0, 1.6), circ(g, 10, 0, 1.6), circ(g, 26.5, 0, 1.4)]),
        part("so", INK, "#efe6cf", 65, [poly(g, [(27, -3.5), (32.5, -4), (35, -1.5), (34.5, 2.5), (31.5, 4.5), (28, 3.5)]),
                                        circ(g, 32, 1.8, 0.9), {"t": "line", "p": W(g, [(28.5, 3.6), (28.5, 5.2)])}])],
        "Trượng xương: đầu là sọ thú, lửa xanh lục.",
        [{"kind": "glow", "color": "#7dff8a", "at": "handL", "size": 6}])


# ---------- móng gắn chân ----------
def talon(x, y, length, deg, curl, thick):
    """Một vuốt cong hình trăng khuyết: gốc (x, y), hướng deg (0 = tới trước, dương = chúi xuống), curl = độ cong xuống."""
    t = math.radians(deg)
    d, n = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t))
    outer, inner = [], []
    steps = 6
    for i in range(steps + 1):
        u = i / steps
        a, b = u * length, curl * u * u * length
        half = thick * (1 - u) * 0.5
        cx, cy = x + a * d[0] + b * n[0], y + a * d[1] + b * n[1]
        outer.append((cx - half * n[0], cy - half * n[1]))
        inner.append((cx + half * n[0], cy + half * n[1]))
    pts = outer + inner[-2::-1]
    return {"t": "poly", "p": [round(v, 1) for p in pts for v in p], "closed": True}


def claws(code, fill, strap, note, length=7.5, edge="#3a3f45", curl=0.45, fx=None, straight=False):
    def set_(dx):
        if straight:  # vuốt hổ: ba lưỡi thẳng dài chĩa tới
            return [talon(1.5 + dx, -4.0, length, -8, 0.04, 2.6), talon(2.0 + dx, -2.4, length + 1.5, 2, 0.04, 2.6), talon(1.5 + dx, -0.8, length, 12, 0.04, 2.6)]
        return [talon(1.0 + dx, -4.2, length * 0.85, -18, curl, 3.0), talon(2.0 + dx, -2.4, length, 4, curl, 3.4), talon(1.5 + dx, -0.6, length * 0.8, 28, curl, 3.0)]
    band = lambda: [{"t": "poly", "p": [-3.2, -7.4, 3.6, -7.4, 3.6, -4.2, -3.2, -4.2], "closed": True}, {"t": "circle", "c": [0.2, -5.8], "r": 0.8}]
    def p(pid, anchor, shapes, fill_, stroke, w, far=False):
        out = {"id": pid, "anchor": anchor, "layer": "nearLimb", "stroke": stroke, "fill": fill_, "width": w, "pair": True, "shapes": shapes}
        if far:
            out["far"] = True
        return out
    parts = [p("mong", "footL", set_(0), fill, edge, 35, True), p("dai", "footL", band(), strap, INK, 40),
             p("mong_tay", "handL", set_(0), fill, edge, 35), p("dai_tay", "handL", band(), strap, INK, 40)]
    e = {"code": code, "parts": parts, "note": note}
    if fx:
        e["fx"] = fx
    return e


ITEMS = [
    club(), axe_stone(),
    spear(),
    sword_straight("TB005", "#c9d1d9", 18, "Kiếm sắt: lưỡi thẳng có rãnh, giơ chếch lên."),
    sword_straight("TB009", "#ff5a3a", 21, "Kiếm rồng lưỡi đỏ rực, giơ chếch lên.", [{"kind": "glow", "color": "#ff7a00", "at": "handL", "size": 7}], 2.0),
    claws("TB010", "#b8c0c8", "#7a5230", "Móng sắt: ba vuốt cong buộc đai da ở cổ chân (và chân trước của thú 4 chân)."),
    claws("TB014", "#e4eaf0", "#3a3a3a", "Móng thép liềm: vuốt dài cong như lưỡi liềm, đai thép.", length=10, curl=0.7),
    claws("TB016", "#1e1a22", "#5b2a7a", "Móng rồng đen, ánh tím.", length=9.5, curl=0.55, edge="#b070ff", fx=[{"kind": "glow", "color": "#a13cff", "at": "footL", "size": 5}]),
    saber(), broadsword(), serrated(), axe_double(),
    pike(), trident(), halberd(),
    bow("TB107", 22, "#6b4526", "Cung dài cao gần bằng người.", w=85),
    bow("TB108", 15, "#3a2a22", "Cung sừng: hai đầu cong ngược, quấn tay cầm.", recurve=True, w=105),
    mace(), thunder(), spiked_club(), bone_staff(), repeater(),
    claws("TB114", "#d9dde2", "#a0522d", "Vuốt hổ: ba lưỡi thẳng dài buộc vào bàn chân.", length=10, straight=True),
]

if __name__ == "__main__":
    data = json.loads(FILE.read_text())
    by = {e["code"]: i for i, e in enumerate(data)}
    for e in ITEMS:
        if e["code"] in by:
            data[by[e["code"]]] = e
        else:
            data.append(e)
    data.sort(key=lambda e: e["code"])
    FILE.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(ITEMS)} món vũ khí → {FILE.relative_to(ROOT)} ({len(data)} món có hình)")
