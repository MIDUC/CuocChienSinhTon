import re, sys
sys.path.insert(0,'.')
from rules import R
from extra import ELEMENTS, ELEMENT_HOMES, GENE_ELEMENT, LINE_EXT, RECESSIVE_VISUAL, NOT_HERITABLE, CHASSIS, PART_BANS, NECK_FAN
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

STATS=[("HP","Máu",1,"8–15","Không","Hết máu thì chết"),
("ATK","Sức đánh",0,"1–4","Có","Sát thương mỗi đòn"),
("DEF","Phòng thủ",0,"0–3","Có","Giảm sát thương nhận vào"),
("SPD","Tốc độ",1,"3–6","Không","Thứ tự ra đòn, di chuyển, săn/chạy trốn"),
("EVA","Né tránh",0,"0–3","Có","Tỉ lệ né đòn"),
("CRT","Chí mạng",0,"0–2","Có","% đòn chí mạng"),
("RNG","Tầm đánh",1,"1","Không","Số ô đánh tới"),
("PER","Giác quan",1,"2–4","Không","Phát hiện địch, mồi, tài nguyên; phá ẩn nấp"),
("INT","Trí tuệ",0,"1–3","Có","+1% kinh nghiệm mỗi điểm; hành vi thông minh"),
("MAG","Phép",0,"0–1","Có","Sức mạnh phép"),
("MRS","Kháng phép",0,"0–2","Có","Giảm sát thương/hiệu ứng phép"),
("REG","Hồi máu",0,"0–1","Có","Máu hồi mỗi nhịp"),
("RES","Miễn dịch",0,"1–3","Có","Kháng bệnh"),
("FER","Sinh sản",0,"1–3","Có","Tỉ lệ sinh mỗi nhịp (FER × 1%); = 0 là không sinh sản"),
("LIF","Tuổi thọ",1,"10–25","Không","Tuổi thọ tối đa, tính bằng quý game (18 nhịp). Gốc loài + Thân chuẩn (+30) ≈ 40–55 quý = 10–14 năm game"),
("FOOD","Nhu cầu ăn",0.1,"0.5–1.5","Không","Đơn vị thức ăn cần mỗi nhịp"),
("SIZ","Kích thước",0.2,"1","Không","Số chỗ chiếm trong sức chứa ô"),
("WRK","Lao động",0,"1–3","Có","Hiệu suất khai thác, xây dựng"),
("SOC","Xã hội / sĩ khí",0,"1–3","Có","Phối hợp đàn, sĩ khí trận"),
("STL","Ẩn nấp",0,"0–2","Có","Khó bị phát hiện, khó bị săn"),
("HEAT","Chịu nóng",0,"1–3","Có","Sống ở ô nóng"),
("COLD","Chịu lạnh",0,"1–3","Có","Sống ở ô lạnh"),
("TOX","Kháng độc",0,"0–2","Có","Giảm sát thương độc"),
("MUT","Đột biến",0,"2","Có","% đột biến khi sinh con"),]
SN={s[0]:s[1] for s in STATS}

GROUPS={"Hình thể":"HT","Chi và bộ phận":"CB","Di chuyển":"DC","Giác quan":"GQ","Tấn công":"TC","Phòng thủ":"PT","Vũ khí sinh học":"VK","Trao đổi chất & chế độ ăn":"TA","Sinh sản":"SS","Miễn dịch":"MD","Thích nghi môi trường":"TN","Trí tuệ":"TT","Xã hội":"XH","Tính cách":"TK","Tâm linh - phép thuật":"PP","Ngoại hình":"NH","Lao động":"LD","Biến đổi đặc biệt":"BD","Gene lỗi - bệnh di truyền":"GL","Gene huyền thoại - bí ẩn":"HY"}
DROP={"Lưỡi dài","Lưỡi dính","Bờm","Vây tai","Một mắt","Gạc nai","Mai bụng","Vòi dài","Chân màng","Râu cảm biến","Mắt lác","Ác mộng"}
RAR=["Thường","Ít gặp","Hiếm","Sử thi","Huyền thoại"]
LOAI={"B":"Bộ phận","H":"Hình ảnh","V":"Vô hình"}
TOB=set("""Thân lùn|Thân cao|Thân mảnh|Thân vạm vỡ|Thân phân đốt|Thân tròn|Thân dài như rắn|Thân nhiều khớp|Thân nặng trịch|Cột sống kép|Thân dẹt|Vảy cá|Lông dày|Giáp xương|Giáp khoáng|Vỏ ốc|Lông nhím|Giáp vỏ cây|Da đá|Lớp lông chống cắn|Da dày|Lớp mỡ dày|Bướu trữ nước|Thân nhẹ như lông|Gai độc|Lông độc|Răng phóng|Gai xương bắn|Thân lỏng|Thân khí|Thân lửa sống|Thân pha lê|Thân kim loại|Thân cây|Phình to|Mọc giáp khi bị thương|Sừng mọc theo tuổi|Lớp vỏ tạm thời|Hóa thú|Biến hình chiến đấu|Hóa đá tự vệ|Biến thái hoàn toàn|Thiên thần sa ngã|Huyết mạch rồng|Kẻ ăn thế giới|Nữ hoàng|Lính chiến|Chế tạo vũ khí|Chế tạo giáp|Dùng công cụ|Kén tơ|Bộ não lớn|Túi bụng|Không chân|Đuôi xoăn|Hội chứng khổng lồ đầu|Khổng lồ bệnh lý|Lùn bệnh lý|Dị dạng xương sống|Què chân|Thân bóng tối|Bóng song sinh|Phân thân|Thu nhỏ tùy ý|Phóng to tùy ý|Đại dương sâu thẳm|Thánh thú|Thân non mãi|Thân dị dạng thích nghi|Lớp keo tự vá|Khiên năng lượng|Vầng hào quang""".split("|"))
TOH=set("""Ngụy trang|Tắc kè đổi màu|Lông trắng tuyết|Ngụy trang theo mùa|Đổi màu cảm xúc|Rụng lông|Bạch tạng bệnh lý|Bệnh da vảy nến|Mắt mờ dần|Mù bẩm sinh|Thân bọc lông tơ|Mùi hôi|Phát sáng nhẹ|Bóng ma vô hình|Chúa tể bóng đêm|Ánh sáng tối thượng|Ngọn lửa vĩnh hằng|Màu cảnh báo|Thân trong suốt|Bóng tối|Ánh sáng thánh|Tàng hình|Biến hình giả dạng|Gene người que nguyên bản|Vua muôn loài|Sống về đêm|Tư thế oai vệ|Dũng cảm|Hung dữ|Nhút nhát|Điên loạn|Lười biếng|Tinh nghịch|Kiêu ngạo|Hiền lành|Mơ mộng|Liều lĩnh|Ham chơi|Lạc quan|Bi quan|Cô độc u sầu|Ẩn dật|Nóng nảy|Bình tĩnh|Tham ăn|Tự tin|Thủ lĩnh bẩm sinh|Bạo chúa|Sẹo chằng chịt|Tiếng gầm|Hát gọi đàn|Nhảy múa giao tiếp|Chào hỏi nghi lễ|Chải lông cho nhau|Hình xăm bộ lạc|Run tay|Tăng động|Động kinh|Teo cơ|Mặt trăng máu|Lời nguyền vĩnh cửu|Ác mộng|Linh hồn anh hùng|Hư không|Thiên tai sống|Óc thẩm mỹ|Khói mù|Mực đen|Ánh sáng chói|Thân chuyển mùa|Thức tỉnh khi cận tử|Cuồng nộ|Sốt chiến đấu|Bóng ma|Tiếng rít chói tai|Bộ não lớn|Nhìn đêm|Mắt kép""".split("|"))
MULT=[1,1.8,2.8,4]
PEN={"HT":"HP-2","CB":"SPD-1","DC":"HP-2","GQ":"HP-1","TC":"DEF-1","PT":"SPD-1","VK":"HP-2","TA":"SPD-1","SS":"HP-2","MD":"FER-1","TN":"FER-1","TT":"HP-2","XH":"ATK-1","TK":"DEF-1","PP":"HP-2","NH":"STL-1","LD":"ATK-1","BD":"RES-1","GL":"HP-1","HY":"FER-1"}

def parse(s):
    out=[]
    for t in s.split():
        m=re.match(r'([A-Z]+)([+-][\d.]+)$',t); assert m,(s,t)
        out.append([m.group(1),float(m.group(2))])
    return out
def fmt(lst):
    r=[]
    for k,v in lst:
        if v==0: continue
        vs=('%+.2f'%v).rstrip('0').rstrip('.')
        r.append(f"{k}{vs}")
    return ", ".join(r)
def scale(lst,m):
    o=[]
    for k,v in lst:
        if abs(v)>=99: o.append([k,v]); continue
        nv=v*m
        nv=round(nv) if abs(v)>=1 and float(v).is_integer() else round(nv,2)
        o.append([k,nv])
    return o

rows=[];cnt={}
for fn in ['genes.txt','genes2.txt']:
    g=None
    for l in open(fn,encoding='utf8'):
        l=l.rstrip('\n')
        if l.startswith('# '): g=l[2:];continue
        if not l.strip(): continue
        name,L,r,base,lvl,pre,cost,desc,src,inter=l.split('|')
        tiers=[n for n in name.split('/')]
        for i,n in enumerate(tiers):
            if fn=='genes.txt' and n in DROP: continue  # gene bỏ ở bản đầu; thêm lại thì ghi cuối nhóm trong genes2.txt
            code=GROUPS[g]; cnt[code]=cnt.get(code,0)+1
            bb=parse(base)
            for k,v in re.findall(r'\(([A-Z]+)([+-][\d.]+)\)',cost):
                if k not in [x[0] for x in bb]: bb.append([k,float(v)])
            b=scale(bb,MULT[i]); lv=scale(parse(lvl),MULT[i])
            rr=min(4,int(r)+i)
            c=cost if cost else "—"
            d=desc
            # diet base genes: FOOD is efficiency, not need
            if code=="TA" and src=="N":
                eff=[v for k,v in b if k=="FOOD"]
                b=[x for x in b if x[0]!="FOOD"]
                if eff: d+=f" Hiệu suất ăn nguồn này: {int(eff[0]*100)}%."
            if rr>=3 and c=="—" and not any(v<0 for k,v in b):
                extra=parse(f"FOOD+{0.1*(rr-2):.1f} "+PEN[code])
                b+=extra
                c="Cái giá cân bằng: "+fmt(extra)
            elif c=="—":
                neg=[x for x in b if x[1]<0]
                if neg: c="Giảm: "+fmt(neg)
            if len(tiers)>1:
                d+=f" (Bậc {i+1}/{len(tiers)} của dòng {tiers[0]}.)"
                it=(inter+"; " if inter else "")+"Cùng dòng chỉ giữ bậc cao nhất."
                if i>0 and c!="—": c+=" (nặng hơn theo bậc)"
            else: it=inter
            role={"N":"Nền","D":"Đặc trưng","A":"Ẩn (chờ kích hoạt)","T":"Chỉ qua tiêm","B":"Chỉ boss"}.get(src) or ("Mốc hành động: "+src[2:])
            her="Có"
            if src=="T": her="Chỉ lan qua sinh sản sau khi tiêm (~50%)"
            if n=="Linh hồn anh hùng": her="Không"
            if n in("Bất tử sinh học","Tim bất tử","Thể chất thần thánh","Bất tử linh hồn"): her="Có, nhưng con mang gene không tự sinh sản (chỉ lan khi tiêm cho con khác)"
            if n in("Vô sinh","Vô sinh di truyền")+RECESSIVE_VISUAL: her="Có (gene lặn)"
            if n in NOT_HERITABLE or src=="B": her="Không"
            tp=LOAI[L]
            if L=="V" and (n in TOB or tiers[0] in TOB): tp="Bộ phận"
            if L=="V" and (n in TOH or tiers[0] in TOH): tp="Hình ảnh"
            rows.append([f"{code}{cnt[code]:03d}",n,g,tp,RAR[rr],role,fmt(b) or "—",fmt(lv) or "—",pre or "—",c,it or "—",her,d])
# Dòng gene nối tiếp gene đã phát hành (T34: Thân hai đầu → Ba đầu → Năm đầu): sửa mô tả để xuất cấu hình nhận ra dòng.
for head,more in LINE_EXT.items():
    chain=[head]+more
    for i,nm_ in enumerate(chain):
        r=next(x for x in rows if x[1]==nm_)
        r[12]+=f" (Bậc {i+1}/{len(chain)} của dòng {head}.)"
        r[10]=(r[10]+"; " if r[10]!="—" else "")+"Cùng dòng chỉ giữ bậc cao nhất."
# Nguyên tố của gene (T34 mục 13): cột Nguyên tố + Bộ phận nhà
EL_NAME={e[0]:e[1] for e in ELEMENTS}; HOME_NAME=dict(ELEMENT_HOMES)
_gn={r[1]:r for r in rows}
for gname,(el,home) in GENE_ELEMENT.items():
    assert gname in _gn,("GENE_ELEMENT: không có gene",gname); assert el in EL_NAME and home in HOME_NAME,(gname,el,home)
for r in rows:
    el=GENE_ELEMENT.get(r[1]); r+= [EL_NAME[el[0]],HOME_NAME[el[1]]] if el else ["—","—"]
assert all(v>=50 for v in cnt.values()),cnt  # thêm gene mới chỉ thêm vào cuối nhóm
names=[r[1] for r in rows]; assert len(set(names))==len(names),len(names)

wb=Workbook()
H=Font(bold=True,color="FFFFFF"); HF=PatternFill("solid",fgColor="2F4F4F")
thin=Side(style="thin",color="CCCCCC"); BR=Border(top=thin,bottom=thin,left=thin,right=thin)
def sheet(ws,head,data,widths):
    ws.append(head)
    for c in ws[1]: c.font=H; c.fill=HF; c.alignment=Alignment(wrap_text=True,vertical="center")
    for r in data: ws.append(r)
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment=Alignment(wrap_text=True,vertical="top"); c.border=BR
    for i,w in enumerate(widths): ws.column_dimensions[get_column_letter(i+1)].width=w
    ws.freeze_panes="A2"; ws.auto_filter.ref=ws.dimensions

ws=wb.active; ws.title="Quy tắc"
sheet(ws,["Mục","Quy tắc","Chi tiết / công thức","Ghi chú"],R,[26,34,90,50])
ws=wb.create_sheet("Gene")
sheet(ws,["Mã","Tên","Nhóm","Loại","Độ hiếm","Vai trò / cách nhận","Chỉ số gốc (+/-)","Tăng mỗi cấp (+/-)","Điều kiện tiên quyết","Xung đột / cái giá","Tương tác","Di truyền được","Mô tả","Nguyên tố","Bộ phận nhà"],rows,[8,24,22,11,11,22,30,20,26,36,34,18,55,11,13])
ws=wb.create_sheet("Chỉ số")
sheet(ws,["Vị trí","Mã","Tên","Sàn (min)","Gốc loài (ngẫu nhiên khi tạo loài)","Được = 0?","Ý nghĩa"],[[i]+list(s[:3])+[s[3],s[4],s[5]] for i,s in enumerate(STATS)],[7,8,18,10,22,10,55])
ws.append([]); ws.append(["","Không có trần cho mọi chỉ số. −99 trong bảng gene = ép về sàn. Chỉ số = max(Sàn, Gốc loài + Σ gốc gene + (Cấp−1) × Σ tăng/cấp)."])
ws.append(["","Cột Vị trí = chỉ mục trong mảng smallint[] lưu DB. Không đổi thứ tự; chỉ số mới chỉ thêm vào cuối."])
ws=wb.create_sheet("Nhóm gene")
import collections
agg=collections.defaultdict(lambda:collections.Counter())
for r in rows: agg[r[2]][r[3]]+=1; agg[r[2]][r[4]]+=1
sheet(ws,["Mã nhóm","Nhóm","Số gene","Bộ phận","Hình ảnh","Vô hình"]+RAR,[[GROUPS[g],g,50,agg[g]["Bộ phận"],agg[g]["Hình ảnh"],agg[g]["Vô hình"]]+[agg[g][x] for x in RAR] for g in GROUPS],[10,28,9,9,9,9,9,9,9,9,11])
tot=collections.Counter(r[3] for r in rows); print(tot, collections.Counter(r[4] for r in rows))
from extra import BUILDINGS, POOLS
ws=wb.create_sheet("Công trình")
sheet(ws,["Mã","Tên","Tác dụng (đề xuất)","Rủi ro / cái giá","Nguồn","Trạng thái","Hạng"],BUILDINGS,[8,20,60,40,22,14,12])
from extra import RESOURCES, DIETS, TERRAINS, MILESTONES
ws=wb.create_sheet("Chế độ ăn")
sheet(ws,["Mã gene","Tên","Nguồn ăn (hiệu suất %)"],[[c,next(r[1] for r in rows if r[0]==c),", ".join(f"{s} {e}%" for s,e in v)] for c,v in DIETS.items()],[10,24,40])
ws.append([]); ws.append(["","Nguồn: "+", ".join(f"{k} = {n}" for k,n in RESOURCES)+", THIT = săn con khác."])
ws=wb.create_sheet("Loại ô")
from extra import TERRAIN_ADAPT
sheet(ws,["Mã","Tên","Sức chứa (Σ SIZ)","Tài nguyên (tối đa / hồi mỗi nhịp)","Nhiệt","Ẩm","Sáng","Đặc biệt","Gene thích nghi"],
      [[c,n,cap,", ".join(f"{k} {m}/{r}" for k,(m,r) in res.items()),h,u,l,x,TERRAIN_ADAPT.get(c,"")]
       for c,n,cap,res,h,u,l,x in TERRAINS],[18,18,16,60,9,12,12,16,32])
ws=wb.create_sheet("Mốc hành động")
sheet(ws,["Mã gene","Tên","Bộ đếm","Mốc"],[[c,next(r[1] for r in rows if r[0]==c),k,v] for c,(k,v) in MILESTONES.items()],[10,24,20,10])
ws.append(["","","age = tuổi tính bằng nhịp (576 nhịp = 8 năm game)",""])
from extra import ATTACKS, FLIGHT, THORNS, POISON_SKIN, MOUNT_PLANS, EQUIPMENT
NAMES={r[0]:r[1] for r in rows}; NAMES.update({e[0]:"(trang bị) "+e[1] for e in EQUIPMENT})
nm=lambda c: NAMES[c]
KIEU={"gan":"Gần","xa":"Xa","lao":"Lao từ trên cao"}
HU={"doc":"trúng độc","bong":"bỏng","mau":"chảy máu","choang":"choáng (mất lượt)","troi":"bị trói (mất lượt)","giap":"giảm 30% phòng thủ"}
ws=wb.create_sheet("Đòn đánh")
sheet(ws,["Mã đòn","Tên","Gene / trang bị mở (một trong)","Kiểu","Tầm (ô)","Sức (% ATK/MAG)","Loại","Cần tay","Số mục tiêu","Hiệu ứng"],
      [[i,n,", ".join(f"{c} {nm(c)}" for c in g.split()) or "Mọi con",KIEU[m],"bất kỳ" if r>=99 else r,pw,"Phép" if d=="phep" else "Vật lý","Có" if h else "",t,
        (f"{HU[e[0]]} {e[1]//10}%"+(f", {e[2]} lượt" if e[2] else "")) if e else ""] for i,n,g,m,r,pw,d,h,t,e in ATTACKS],[10,20,60,14,8,14,9,8,11,30])
ws.append([])
ws.append(["","Bay",", ".join(f"{c} {nm(c)}: {'lượn' if v==1 else 'bay cao'}" for c,v in FLIGHT.items())])
ws.append(["","Gai phản đòn",", ".join(f"{c} {nm(c)}: {v/100:g} máu" for c,v in THORNS.items())+"; da độc: "+", ".join(f"{c} {nm(c)}" for c in POISON_SKIN)])
ws.append(["","Cưỡi được","Dáng "+", ".join(f"{c} {nm(c)}" for c in MOUNT_PLANS)+", và con có cánh không phải dáng đứng thẳng/giọt nhớt; to bằng hoặc hơn người cưỡi."])
from extra import EQUIPMENT, EQUIP_SLOTS, EQUIP_LEVEL, EQUIP_BREAK, WEAPON_KINDS, WEAPON_KIND
O=dict(EQUIP_SLOTS); LK=dict(WEAPON_KINDS); AN={a[0]:a[1] for a in ATTACKS}
from extra import CRAFT_FAITH, RECIPES
equip_info = {c: (n, r) for c, n, _, r, *_ in EQUIPMENT}
recipe_rows = []
for code, cost in RECIPES:
    if code not in equip_info:
        raise ValueError(f"Trang bị không tồn tại: {code}")
    name, rarity = equip_info[code]
    recipe_rows.append([code, name, rarity, cost, CRAFT_FAITH[rarity]])
sheet(wb.create_sheet("Công thức rèn"),
      ["Mã trang bị", "Tên", "Độ hiếm", "Nguyên liệu", "Tín ngưỡng"],
      recipe_rows, [15, 26, 18, 62, 16])
from extra import MATERIALS
sheet(wb.create_sheet("Vật liệu"), ["Mã", "Tên", "Mô tả ngắn", "Gene"], MATERIALS, [10, 26, 44, 75])
ws=wb.create_sheet("Trang bị")
CAN=lambda nd: "Tay rảnh (cầm tay)" if nd=="tay" else "Có chân (gắn vào chân)" if nd=="chan" else ("Gắn vào: "+" hoặc ".join(NAMES[c] for c in nd.split())) if nd else ""
sheet(ws,["Mã","Tên","Ô","Loại","Độ hiếm","Cấp cần","Cộng thẳng","Cộng %","Đòn mở","Cần","Hình"],
      [[c,n,O[sl],LK.get(WEAPON_KIND.get(c),""),r,EQUIP_LEVEL[r],f,(" ".join(x+"%" for x in p.split()) if p else ""),(f"{a} {AN[a]}" if a else ""),CAN(nd),d] for c,n,sl,r,f,p,a,d,nd in EQUIPMENT],[8,18,10,13,11,8,26,12,18,34,40])
ws.append([])
ws.append(["","Luật","Mỗi cá thể đeo mỗi ô tối đa 1 món. Vũ khí cầm tay cần tay rảnh (dáng đứng thẳng, nhân mã, không chân); con không có tay dùng vũ khí gắn ngoài (móng sắt gắn chân, bọc sừng, nanh bạc, lưỡi đuôi, ngòi độc) nếu có bộ phận tương ứng; giọt nhớt không mặc giáp, đội mũ; yên chỉ đeo cho thú cưỡi được. Cộng thẳng trước, cộng % sau (trên chỉ số đã có gene)."])
ws.append(["","Kiểu dáng","Mỗi loại vũ khí có nhiều kiểu (mã khác nhau, hình khác nhau). Cùng loại thì cùng dáng cầm và cùng đòn, chỉ số lệch nhau theo kiểu."])
ws.append(["","Khi chết",f"Đồ về kho người chơi; chết trong trận thì mỗi món có {EQUIP_BREAK//10}% bị vỡ."])
from extra import ELEMENT_FALLBACK, WHOLE_BODY_ELEMENT, HEAD_COUNT, COLOR_MUTATION
HN=dict(ELEMENT_HOMES)
sheet(wb.create_sheet("Nguyên tố"),["Mã","Tên","Màu nền","Màu nhấn","Phát sáng","fx trên bộ phận"],ELEMENTS,[10,12,11,11,11,40])
ws=wb["Nguyên tố"]; ws.append([])
ws.append(["","Dự phòng","; ".join(f"{HN[k]} → "+" → ".join(HN[x] for x in v) for k,v in ELEMENT_FALLBACK.items())])
ws.append(["","Toàn thân",", ".join(WHOLE_BODY_ELEMENT)+": bộ phận chưa có nguyên tố riêng nhuốm 40% nguyên tố thân."])
ws.append(["","Pha màu","Bộ phận có nguyên tố: 70% màu nền nguyên tố + 30% màu chính loài; bộ phận kề nhuốm 15% màu nhấn ở mép nối. Mỗi bộ phận tối đa 1 nguyên tố, mỗi con tối đa 3 nguyên tố (boss không giới hạn). Lửa không chung hoặc kề Nước/Băng."])
sheet(wb.create_sheet("Khung thân"),["Mã dáng","Khung","Tên khung","Họ chi trước","Họ chi sau","Biến thể","Số đầu tối đa","Có cổ"],
      [[c,k,n,f,h,v,m,"Có" if nk else "Không"] for c,k,n,f,h,v,m,nk in CHASSIS],[10,8,16,12,12,12,12,8])
ws=wb["Khung thân"]; ws.append([])
ws.append(["","Cấm ghép","; ".join(f"{p} trên {k}{(' '+v) if v else ''}" for p,k,v in PART_BANS)])
ws.append(["","Quạt cổ","; ".join(f"{n} đầu: {s} đốt, đầu phụ {c}%, xòe {a}°, {r} hàng" for n,s,c,a,r in NECK_FAN)])
ws.append(["","Số đầu",", ".join(f"{k} = {v}" for k,v in HEAD_COUNT.items())])
ws.append(["","Đột biến hình",", ".join(f"{k} = {v}" for k,v in COLOR_MUTATION.items())])
ws=wb.create_sheet("Bể quay")
sheet(ws,["Vé","Giá (Điểm Tín Ngưỡng)","Vật phẩm","Nhóm","Tỉ lệ đề xuất","Ghi chú"],POOLS,[10,12,34,16,12,50])
wb.save(sys.argv[1] if len(sys.argv)>1 else '../GameQue_QuyTac_Gene.xlsx'); print("saved")
