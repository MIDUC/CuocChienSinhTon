# Công trình đặc biệt và bể quay (đề xuất, chưa chốt)
_B=[
("Cây Thần","Sinh thức ăn đa năng, ăn được với mọi chế độ ăn.","Chiếm 1 ô; sản lượng có hạn mỗi nhịp."),
("Đàn Hiến Tế","Hiến 1 con: một con khác nhận 1 gene ngẫu nhiên của con bị hiến.","Có tỉ lệ ra gene lỗi; con hiến mất vĩnh viễn."),
("Hố Xác","Giữ xác lâu hơn 1 nhịp cho loài ăn xác.","Tăng nguy cơ dịch bệnh trên ô."),
("Suối Nguồn","Tăng hồi máu (REG) cho mọi con trên ô.","—"),
("Lò Lai Ghép","Ghép cặp hai con khác loài.","Con lai tỉ lệ vô sinh cao."),
("Kho Gene","Lưu mẫu gene của một con để tiêm lại sau.","Số khe giới hạn."),
("Tháp Bức Xạ","Tăng tỉ lệ đột biến trên ô.","Tăng gene lỗi."),
("Đá Phong Ấn","Khóa 1 gene, không mất khi sinh sản/đột biến.","Gene bị khóa không nâng bậc được."),
("Đấu Trường","Cho các con trong lãnh thổ đánh tập lấy kinh nghiệm.","Có thể chết khi tập."),
("Lăng Mộ Anh Hùng","Linh hồn anh hùng không hết hạn khi nằm ở đây.","Số chỗ giới hạn."),
("Tượng Tổ Tiên","Tăng sĩ khí (SOC) cho loài trên ô.","—"),
("Tổ Ấp","Tăng tỉ lệ sinh trên ô.","Ăn nhiều hơn."),
("Hầm Ngủ Đông","Con trong hầm không già, không đói.","Không sinh, không lên cấp."),
("Cổng Di Cư","Chuyển con giữa các ô không liền kề.","—"),
("Tháp Dịch Bệnh","Gây bệnh cho địch tấn công lãnh thổ.","Có thể lây sang loài mình."),
("Đá Thời Tiết","Cố định mùa trên ô.","—"),
("Mồi Nhử","Dụ loài săn mồi của địch vào bẫy khi chiến tranh.","Dùng 1 lần."),
]
# Hạng quyết định cỡ trên lưới 10×10 ô nhỏ của một ô đất: Thường 3×3, Đặc biệt 4×4, Huyền thoại 5×5.
_LEGEND={"Cây Thần","Lăng Mộ Anh Hùng","Cổng Di Cư"}
BUILDINGS=[[f"CT{i+1:03d}",n,t,r,"Quay vé 1000đ / sự kiện / ải","Đề xuất","Huyền thoại" if n in _LEGEND else "Đặc biệt"] for i,(n,t,r) in enumerate(_B)]
POOLS=[
["10đ",10,"Tăng tốc ngắn (tua 6–12 nhịp)","Tăng tốc","35%","EV điểm thụ động phải < 10đ"],
["10đ",10,"Thức ăn","Tiêu hao","25%",""],
["10đ",10,"Trang bị Thường","Trang bị","10%","Đeo cho một cá thể"],
["10đ",10,"Mẫu gene Thường","Gene","22%",""],
["10đ",10,"Vé thách đấu","Vé","8%","Hiếm của bể; bảo hiểm sau 10 lần"],
["100đ",100,"Tăng tốc dài (tua 72 nhịp hoặc ×2/×3 trong 1 giờ)","Tăng tốc","25%","EV điểm thụ động phải < 100đ"],
["100đ",100,"Mẫu gene Hiếm","Gene","20%",""],
["100đ",100,"Trang bị Ít gặp / Hiếm","Trang bị","15%","Hiếm 1/3 số lần"],
["100đ",100,"Công trình thường","Công trình","20%",""],
["100đ",100,"Hồi sinh","Vật phẩm","12%",""],
["100đ",100,"Ô tài nguyên","Lãnh thổ","8%","Hiếm của bể; bảo hiểm sau 20 lần"],
["1000đ",1000,"Mẫu gene Sử thi","Gene","33%",""],
["1000đ",1000,"Trang bị Sử thi","Trang bị","10%",""],
["1000đ",1000,"Trang bị Huyền thoại","Trang bị","2%",""],
["1000đ",1000,"Thăng anh hùng","Vật phẩm","25%",""],
["1000đ",1000,"Ô cấp cao","Lãnh thổ","15%",""],
["1000đ",1000,"Công trình đặc biệt","Công trình","10%",""],
["1000đ",1000,"Mẫu gene Huyền thoại","Gene","5%","Bảo hiểm sau 30 lần"],
]

# ---- Dữ liệu cho mô phỏng (giai đoạn 1) ----
# Tài nguyên trên ô. Thứ tự cố định (là chỉ mục mảng tiles.resources trong DB), chỉ thêm vào cuối.
RESOURCES=[("CO","Cỏ / cây"),("DA","Đá / khoáng"),("NUOC","Nước"),("SANG","Ánh sáng"),("XAC","Xác")]
# Chế độ ăn: mã gene -> [(nguồn, hiệu suất %)]. THIT = săn con khác.
DIETS={"TA001":[("CO",100)],"TA002":[("DA",100)],"TA003":[("DA",100)],"TA004":[("XAC",100)],"TA005":[("NUOC",100)],
"TA006":[("THIT",100)],"TA007":[("SANG",50)],"TA008":[("CO",100),("THIT",100),("XAC",100)],"TA009":[("CO",100)],
"TA010":[("SANG",30)],"TA011":[("CO",80)],"TA012":[("CO",80)],"TA013":[("NUOC",100)],"TA033":[("DA",60)],
"TA034":[("SANG",50)],"TA035":[("THIT",70)],"TA036":[("DA",100)],"TA041":[("XAC",60)],"TA042":[("CO",80)],
"TA043":[("CO",60)],"TA044":[("THIT",70)],"TA045":[("DA",80)],"TA046":[("NUOC",70)]}
# Loại ô: tên, sức chứa (Σ SIZ), {tài nguyên: (tối đa, hồi mỗi nhịp)}
TERRAINS=[
("DONG_CO","Đồng cỏ",20,{"CO":(400,30),"NUOC":(100,10),"SANG":(200,200)}, 0, "thuong", "thuong", ""),
("RUNG","Rừng",16,{"CO":(600,40),"NUOC":(100,10),"SANG":(100,100)}, 0, "uot", "thuong", "rung"),
("NUI_DA","Núi đá",12,{"DA":(500,25),"SANG":(200,200)}, -1, "kho", "sang", "da"),
("HO","Hồ nước",10,{"NUOC":(600,50),"CO":(100,10),"SANG":(200,200)}, 0, "nuoc", "thuong", "nuoc"),
("SA_MAC","Sa mạc",10,{"DA":(200,10),"SANG":(400,400)}, 2, "kho", "sang", "nong"),
("DAM_LAY","Đầm lầy",12,{"NUOC":(400,30),"CO":(300,25)},1,"uot","thuong","bun"),
("RUNG_NAM","Rừng Nấm",14,{"CO":(400,30),"SANG":(30,30)},0,"uot","toi","nam"),
("HANG_TOI","Hang tối",8,{"DA":(400,20),"SANG":(0,0)},0,"thuong","toi","toi"),
("HANG_PHA_LE","Hang Pha Lê",8,{"DA":(300,15),"SANG":(100,100)},0,"kho","thuong","pha_le"),
("NUI_CAO","Núi cao",8,{"DA":(300,15),"SANG":(300,300)},-2,"kho","sang","thieu_khi"),
("BANG_GIA","Băng giá",8,{"NUOC":(300,10),"DA":(100,5)},-3,"kho","thuong","bang"),
("NUI_LUA","Núi lửa",8,{"DA":(600,40),"SANG":(300,300)},3,"kho","sang","lua"),
("BIEN_SAU","Biển sâu",14,{"NUOC":(1000,60)},-1,"nuoc","toi","ap_suat"),
("BAI_BIEN","Bãi biển",14,{"NUOC":(300,30),"DA":(150,10)},1,"uot","sang","ven_bien"),
("DAT_DOC","Đất Độc",8,{"CO":(300,20)},1,"uot","thuong","doc"),
("TU_DIA","Tử Địa",6,{},0,"thuong","toi","tu_dia"),
("DAT_THIENG","Đất Thiêng",12,{"CO":(300,30),"NUOC":(200,20),"SANG":(300,300)},0,"thuong","sang","thieng"),
]
# Mỗi ô liệt kê các gene thích nghi, chỉ áp dụng ưu đãi một lần.
TERRAIN_ADAPT = {
    "DONG_CO":"TN012", "RUNG":"TN011 TN044", "NUI_DA":"TN042",
    "HO":"TN007 TN008", "BAI_BIEN":"TN007 TN008 TN046 TN047", "BIEN_SAU":"TN007 TN008 TN027",
    "SA_MAC":"TN043 TN002 TN014", "DAM_LAY":"TN013 TN016", "RUNG_NAM":"TN049",
    "HANG_TOI":"TN009 TN018", "HANG_PHA_LE":"TN009 TN018", "NUI_CAO":"TN042 TN010 TN039",
    "BANG_GIA":"TN005 TN023 TN041 TN048", "NUI_LUA":"TN022", "DAT_DOC":"TN017",
}
# Khe gene nền: tên khe, các mã được phép (chọn đúng 1)
SLOTS=[("Hình thể",["HT001"]),("Dáng cơ thể",["HT039","HT038","HT052","HT051","CB014","HT053","HT054","HT055"]),("Tay",["CB001"]),("Chân",["CB002"]),("Mắt",["CB003"]),
("Di chuyển",["DC001"]),("Tấn công",["TC001"]),("Phòng thủ",["PT001"]),("Chế độ ăn",list(DIETS)),
("Giới tính",["SS001","SS002","SS003","SS004"]),("Miễn dịch",["MD001"]),("Trí tuệ",["TT001"]),("Phép",["PP001"]),
("Màu",["NH001","NH002","NH003","NH004","NH005","NH006","NH007","NH008","NH009","NH010","NH011","NH012","NH013","NH014","NH015"]),("Lao động",["LD001"])]
# Mốc hành động: mã gene -> (bộ đếm hoặc 'age' tính bằng nhịp, mốc)
MILESTONES={"NH043":("battlesSurvived",10),"HY001":("kills",20),"HY002":("kills",200),"HY003":("battlesSurvived",100),
"HY011":("age",576),"HY025":("preyEaten",50),"HY026":("nearDeathSurvived",10),"HY027":("workTicks",1000),
"HY028":("offspring",30),"HY030":("tilesVisited",100),"HY031":("hungerSurvived",20)}
# Xung đột dạng "mọi gene X" chưa xử lý tự động; các xung đột theo tên/dòng được xuất ra genes.json.

# ---- Đánh nhau ----
# Mức bay: 1 = lượn (có cánh: vượt khoảng cách, lao xuống, vẫn bị đánh gần), 2 = bay cao (gene Bay: đánh gần không với tới)
FLIGHT={"CB004":1,"CB005":1,"CB006":1,"CB007":1,"DC007":1,"DC008":2,"DC009":2,"DC010":2}

# Đòn đánh: mỗi con có đòn "Đấm/đá" + mọi đòn mà gene của nó mở. Mỗi lượt tự chọn đòn hợp nhất.
# (mã, tên, gene hoặc trang bị mở (một trong), kiểu, tầm ô, sức % ATK hoặc MAG, loại vat/phep, cần tay, số mục tiêu, hiệu ứng (loại, tỉ lệ ‰, số lượt) hoặc None)
# kiểu: gan = phải áp sát · xa = bắn/ném/phun khi khoảng cách ≤ tầm · lao = có cánh lao xuống từ trên cao, bất kể khoảng cách
# hiệu ứng: doc (mất máu theo TOX mỗi lượt), bong (bỏng), mau (chảy máu), choang (mất lượt), troi (bị trói, mất lượt), giap (giảm 30% phòng thủ)
ATTACKS=[
 ("DANH","Đấm, đá","", "gan",1,100,"vat",False,1,None),
 ("CAN","Cắn","CB023 CB024 CB025 TC007 TC008 TB012","gan",1,115,"vat",False,1,("mau",300,2)),
 ("VUOT","Cào vuốt","CB036 CB037 CB038 TB010 TB014 TB016","gan",1,120,"vat",False,1,("mau",400,2)),
 ("HUC","Húc sừng","CB020 CB021 CB022 TC009 TC046 TB011","gan",1,125,"vat",False,1,("choang",150,1)),
 ("MO","Mổ","CB028","gan",1,110,"vat",False,1,None),
 ("DA","Đá xoáy","TC005 TC006","gan",1,110,"vat",False,1,None),
 ("DUOI","Quật đuôi","CB017 CB019 TC011 TB013","gan",2,95,"vat",False,2,None),
 ("XUCTU","Quất xúc tu","CB047 CB048","gan",2,105,"vat",False,1,("troi",200,1)),
 ("SIET","Siết chặt","TC036","gan",1,110,"vat",False,1,("troi",500,1)),
 ("NOC","Chích nọc độc","VK001 VK002 TB015","gan",1,90,"vat",False,1,("doc",1000,3)),
 ("NOCTE","Nọc tê liệt","VK037","gan",1,80,"vat",False,1,("choang",400,1)),
 ("KHIDOC","Xả khí độc","VK014","gan",1,60,"vat",False,3,("doc",1000,2)),
 ("GAY","Gậy, đá cầm tay","TT011 TB001","gan",1,125,"vat",True,1,None),
 ("VUKHI","Vũ khí thô","TT012","gan",1,155,"vat",True,1,("mau",300,2)),
 ("CHEM","Chém","TB002 TB005 TB009","gan",1,140,"vat",True,1,("mau",300,2)),
 ("DAM","Đâm giáo","TB003","gan",2,125,"vat",True,1,None),
 ("DAP","Đập búa","TB007","gan",1,150,"vat",True,1,("choang",250,1)),
 ("NO","Bắn nỏ","TB006","xa",4,115,"vat",True,1,("choang",100,1)),
 ("QUAPHEP","Cầu phép","TB008","xa",4,120,"phep",True,1,None),
 ("NEMDA","Ném đá","TC012","xa",3,65,"vat",True,1,None),
 ("NEMLAO","Ném lao","TC013","xa",5,80,"vat",True,1,None),
 ("CUNG","Bắn cung","TT052 TB004","xa",5,95,"vat",True,1,None),
 ("BANGAI","Bắn gai","TC034 VK034","xa",3,80,"vat",False,1,None),
 ("RANGPHONG","Răng phóng","VK024","xa",2,95,"vat",False,1,("mau",300,2)),
 ("PHUNDOC","Phun độc","VK003","xa",3,70,"vat",False,1,("doc",1000,3)),
 ("MUADOC","Mưa độc","VK004","xa",5,55,"vat",False,3,("doc",1000,3)),
 ("AXIT","Phun axit","VK005","xa",2,90,"vat",False,1,("giap",1000,0)),
 ("LUA","Phun lửa","VK006","xa",2,100,"vat",False,2,("bong",1000,2)),
 ("NUOC","Phun nước áp lực","VK025","xa",2,85,"vat",False,1,None),
 ("LUOITO","Bắn lưới tơ","VK011","xa",2,30,"vat",False,1,("troi",800,1)),
 ("SET","Sét sinh học","VK010","xa",4,110,"vat",False,1,("choang",250,1)),
 ("BANGTIEN","Băng tiễn","PP006","xa",3,100,"phep",False,1,("choang",150,1)),
 ("SETTROI","Sét trời","PP007","xa",4,110,"phep",False,2,None),
 ("LAO","Lao từ trên cao","CB004 CB005 CB006 CB007 DC007 DC008 DC009 DC010","lao",99,120,"vat",False,1,None),
]
# Phản đòn khi bị đánh gần: gai đâm lại kẻ đánh (máu ×100) · gene làm kẻ đánh trúng độc
THORNS={"CB043":50,"CB044":100,"VK019":50}
POISON_SKIN=["VK019","VK035"]
# Dáng cưỡi được (gene Cưỡi thú): thêm mọi con có cánh không phải dáng đứng thẳng
MOUNT_PLANS=["HT038","HT051","HT055","CB014"]

# ---- Trang bị: đeo cho TỪNG cá thể, tăng mạnh chỉ số ----
# Ô: vu_khi, giap, mu (mọi dáng trừ giọt nhớt), bua (ai cũng đeo), yen (đeo cho thú cưỡi được). Mỗi ô 1 món.
# Vũ khí có 2 loại theo cột "cần": "tay" = cầm tay (cần tay rảnh); còn lại là vũ khí GẮN NGOÀI cho con không cần tay:
#   "chan" = gắn vào chân (dáng có chân), hoặc danh sách gene bộ phận để gắn vào (sừng, nanh, đuôi, ngòi độc).
# (mã, tên, ô, độ hiếm, cộng thẳng, cộng %, đòn mở, mô tả hình, cần)
EQUIP_SLOTS=[("vu_khi","Vũ khí"),("giap","Giáp"),("mu","Mũ"),("bua","Bùa"),("yen","Yên cưỡi")]
EQUIP_LEVEL={"Thường":1,"Ít gặp":3,"Hiếm":6,"Sử thi":10,"Huyền thoại":15}   # cấp cá thể tối thiểu để đeo
EQUIP_BREAK=200   # ‰: chết trong trận thì món đồ vỡ; còn lại (và mọi cái chết khác) đồ trở về kho
EQUIPMENT=[
 ("TB001","Gậy gỗ","vu_khi","Thường","ATK+2","","GAY","Cây gậy cầm tay.","tay"),
 ("TB002","Rìu đá","vu_khi","Thường","ATK+3 CRT+2","","CHEM","Rìu lưỡi đá buộc dây.","tay"),
 ("TB003","Giáo tre","vu_khi","Ít gặp","ATK+3 RNG+1","","DAM","Giáo dài, đâm xa 2 ô.","tay"),
 ("TB004","Cung gỗ","vu_khi","Ít gặp","ATK+2 RNG+4","","CUNG","Cung và ống tên.","tay"),
 ("TB005","Kiếm sắt","vu_khi","Hiếm","ATK+6 CRT+5","","CHEM","Thanh kiếm sắt.","tay"),
 ("TB006","Nỏ","vu_khi","Hiếm","ATK+4 RNG+4","","NO","Nỏ bắn tên nặng, có thể làm choáng.","tay"),
 ("TB007","Búa chiến","vu_khi","Hiếm","ATK+8 SPD-1","","DAP","Búa nặng, đập choáng.","tay"),
 ("TB008","Trượng phép","vu_khi","Sử thi","MAG+6 MRS+2","MAG+20","QUAPHEP","Trượng gắn ngọc, bắn cầu phép.","tay"),
 ("TB009","Kiếm rồng","vu_khi","Huyền thoại","ATK+10 CRT+10","ATK+25","CHEM","Kiếm lưỡi đỏ rực, tỏa hơi nóng.","tay"),
 ("TB010","Móng sắt","vu_khi","Thường","ATK+3 CRT+3","","VUOT","Bộ móng sắt buộc vào bàn chân trước.","chan"),
 ("TB011","Bọc sừng sắt","vu_khi","Ít gặp","ATK+5 DEF+1","","HUC","Chụp sắt nhọn trên sừng.","CB020 CB021 CB022"),
 ("TB012","Nanh bạc","vu_khi","Ít gặp","ATK+4 CRT+6","","CAN","Bọc bạc cho nanh.","CB023 CB024 CB025"),
 ("TB013","Lưỡi đuôi","vu_khi","Hiếm","ATK+6 EVA+1","","DUOI","Lưỡi dao buộc đầu đuôi, quật 2 ô.","CB016 CB017 CB019"),
 ("TB014","Móng thép liềm","vu_khi","Sử thi","ATK+9 CRT+8 SPD+1","","VUOT","Móng thép cong như lưỡi liềm.","chan"),
 ("TB015","Ngòi thép độc","vu_khi","Hiếm","ATK+4 TOX+4","","NOC","Ngòi thép tẩm độc gắn đuôi/bụng.","CB045"),
 ("TB016","Móng rồng","vu_khi","Huyền thoại","ATK+12 CRT+10","ATK+25","VUOT","Móng đen của rồng, cào xé cả giáp.","chan"),
 ("TB020","Giáp lá","giap","Thường","DEF+2","","","Áo kết lá.",""),
 ("TB021","Giáp da","giap","Thường","DEF+3 HP+2","","","Áo da thú.",""),
 ("TB022","Giáp đá","giap","Ít gặp","DEF+5 SPD-1","","","Tấm đá buộc ngực.",""),
 ("TB023","Giáp xích","giap","Hiếm","DEF+7 HP+4","","","Áo lưới sắt.",""),
 ("TB024","Giáp vảy rồng","giap","Sử thi","DEF+10 HP+8 HEAT+3","","","Giáp vảy đỏ.",""),
 ("TB025","Giáp thần","giap","Huyền thoại","DEF+12 HP+10","HP+20","","Giáp vàng phát sáng.",""),
 ("TB040","Mũ lá","mu","Thường","DEF+1 COLD+1","","","Mũ kết lá.",""),
 ("TB041","Mũ sừng","mu","Ít gặp","DEF+2 ATK+2","","","Mũ gắn hai sừng.",""),
 ("TB042","Mũ sắt","mu","Hiếm","DEF+4 HP+3","","","Mũ sắt tròn.",""),
 ("TB043","Vương miện","mu","Sử thi","SOC+5 INT+3 MAG+2","","","Vương miện vàng.",""),
 ("TB044","Mũ chiến thần","mu","Huyền thoại","DEF+6 ATK+5 CRT+10","","","Mũ có mào lông đỏ.",""),
 ("TB060","Vòng răng thú","bua","Thường","ATK+1 CRT+3","","","Vòng cổ xâu răng.",""),
 ("TB061","Bùa gió","bua","Ít gặp","SPD+3 EVA+3","","","Bùa lông chim.",""),
 ("TB062","Bùa máu","bua","Hiếm","HP+8 REG+2","","","Bùa đá đỏ.",""),
 ("TB063","Ngọc tinh linh","bua","Sử thi","MAG+5 MRS+5 PER+3","","","Ngọc xanh phát sáng.",""),
 ("TB064","Tim phượng hoàng","bua","Huyền thoại","HP+15 REG+5","HP+25","","Viên đá lửa đập như tim.",""),
 ("TB080","Yên da","yen","Ít gặp","SPD+2 DEF+2","","","Yên da cho thú cưỡi.",""),
 ("TB081","Yên chiến","yen","Sử thi","SPD+4 DEF+5 HP+5","","","Yên có giáp cho thú cưỡi.",""),
 # Kiểu dáng khác của cùng loại vũ khí: cùng đòn, cùng dáng cầm, chỉ số lệch nhau một chút
 ("TB100","Đao cong","vu_khi","Hiếm","ATK+5 CRT+8","","CHEM","Lưỡi cong một cạnh, chém nhanh.","tay"),
 ("TB101","Kiếm rộng","vu_khi","Hiếm","ATK+8 CRT+3 SPD-1","","CHEM","Lưỡi bản to, nặng tay.","tay"),
 ("TB102","Kiếm răng cưa","vu_khi","Sử thi","ATK+9 CRT+6","","CHEM","Một cạnh răng cưa, vết chém khó cầm máu.","tay"),
 ("TB103","Rìu chiến hai lưỡi","vu_khi","Hiếm","ATK+7 CRT+4 SPD-1","","CHEM","Rìu sắt hai lưỡi trăng khuyết.","tay"),
 ("TB104","Thương sắt","vu_khi","Hiếm","ATK+6 RNG+1 CRT+3","","DAM","Cán gỗ sẫm, mũi sắt dài, tua đỏ.","tay"),
 ("TB105","Đinh ba","vu_khi","Hiếm","ATK+5 RNG+1 DEF+1","","DAM","Ba mũi nhọn có ngạnh.","tay"),
 ("TB106","Kích","vu_khi","Sử thi","ATK+9 RNG+1 CRT+5","","DAM","Mũi giáo kèm lưỡi trăng khuyết một bên.","tay"),
 ("TB107","Cung dài","vu_khi","Hiếm","ATK+3 RNG+6","","CUNG","Cung cao gần bằng người, bắn xa.","tay"),
 ("TB108","Cung sừng","vu_khi","Sử thi","ATK+6 RNG+5 CRT+5","","CUNG","Cung ghép sừng, hai đầu cong ngược.","tay"),
 ("TB109","Chùy gai","vu_khi","Hiếm","ATK+7 CRT+3","","DAP","Quả chùy tròn tua gai.","tay"),
 ("TB110","Búa thần sấm","vu_khi","Huyền thoại","ATK+14 SPD-1","ATK+20","DAP","Búa đầu vuông viền vàng, tia sét quanh đầu búa.","tay"),
 ("TB111","Gậy gai","vu_khi","Ít gặp","ATK+4","","GAY","Gậy đầu to đóng đinh.","tay"),
 ("TB112","Trượng xương","vu_khi","Hiếm","MAG+4 TOX+2","","QUAPHEP","Trượng xương, đầu là sọ thú, lửa xanh lục.","tay"),
 ("TB113","Nỏ liên châu","vu_khi","Sử thi","ATK+5 RNG+4 SPD+2","","NO","Nỏ có hộp tên trên lưng, bắn liên tiếp.","tay"),
 ("TB114","Vuốt hổ","vu_khi","Ít gặp","ATK+4 CRT+5","","VUOT","Ba lưỡi thẳng dài buộc vào bàn chân.","chan"),
]

# Loại vũ khí: mỗi loại có nhiều kiểu dáng (món khác mã). Cùng loại thì cùng dáng cầm và cùng đòn.
WEAPON_KINDS=[("kiem","Kiếm"),("riu","Rìu"),("gay","Gậy"),("giao","Giáo"),("cung","Cung"),("no","Nỏ"),("bua","Búa, chùy"),
              ("truong","Trượng"),("mong","Móng gắn chân"),("sung","Bọc sừng"),("nanh","Bọc nanh"),("duoi","Lưỡi đuôi"),("ngoi","Ngòi độc")]
WEAPON_KIND={
 "TB001":"gay","TB111":"gay",
 "TB002":"riu","TB103":"riu",
 "TB003":"giao","TB104":"giao","TB105":"giao","TB106":"giao",
 "TB004":"cung","TB107":"cung","TB108":"cung",
 "TB005":"kiem","TB009":"kiem","TB100":"kiem","TB101":"kiem","TB102":"kiem",
 "TB006":"no","TB113":"no",
 "TB007":"bua","TB109":"bua","TB110":"bua",
 "TB008":"truong","TB112":"truong",
 "TB010":"mong","TB014":"mong","TB016":"mong","TB114":"mong",
 "TB011":"sung","TB012":"nanh","TB013":"duoi","TB015":"ngoi",
}
assert set(WEAPON_KIND)=={e[0] for e in EQUIPMENT if e[2]=="vu_khi"}, "mỗi vũ khí phải có loại"

# Món nào mở đòn nào: tự thêm mã món vào danh sách gene của đòn, khỏi chép tay ở ATTACKS
for _i,_a in enumerate(ATTACKS):
    _codes=_a[2].split()+[e[0] for e in EQUIPMENT if e[6]==_a[0] and e[0] not in _a[2].split()]
    ATTACKS[_i]=(_a[0],_a[1]," ".join(_codes))+_a[3:]

# Mã đã phát hành chỉ được thêm vào cuối. HY* = gene nhóm HY có độ hiếm Huyền thoại, lấy từ danh mục gene khi xuất
# (bỏ 11 gene Sử thi như Kẻ chịu đói vì chúng lan rộng trong đàn, làm tinh hoa quá dễ kiếm).
MATERIALS = [
    ("VL001", "Lông thú", "Lớp lông giữ ấm", "PT007 PT008 PT043 NH037"),
    ("VL002", "Lông vũ", "Lông nhẹ từ cánh chim", "CB005"),
    ("VL003", "Da thú", "Da bền để may giáp và yên", "PT001 PT002 PT003 PT004"),
    ("VL004", "Vảy", "Vảy cứng bảo vệ cơ thể", "PT005 PT006 NH018"),
    ("VL005", "Xương", "Xương cứng làm lõi vũ khí", "PT009 VK034 CB019"),
    ("VL006", "Sừng", "Sừng chắc để gia cố trang bị", "CB020 CB021 CB022 PT003"),
    ("VL007", "Nanh vuốt", "Răng và móng sắc nhọn", "CB023 CB024 CB025 CB036 CB037 CB038 VK024"),
    ("VL008", "Độc tố", "Dịch độc dùng tẩm vũ khí", "VK001 VK002 VK003 VK004 VK014 VK019 VK035 VK036 VK037 VK041 CB045"),
    ("VL009", "Tơ", "Sợi bền để bện dây và khâu da", "VK011 VK012 VK039 VK047 CB046"),
    ("VL010", "Axit", "Dịch ăn mòn", "VK005 VK020 VK029 VK031"),
    ("VL011", "Vỏ mai", "Mảnh vỏ cứng làm giáp", "PT027 PT028 PT046"),
    ("VL012", "Quặng sinh học", "Khoáng chất tích tụ trong cơ thể", "PT010 PT011 PT042 VK046"),
    ("VL013", "Tinh thể sáng", "Tinh thể giữ ánh sáng", "CB049 NH038 NH039 VK021"),
    ("VL014", "Pin sinh học", "Mô tích điện", "CB050 VK009 VK010 VK045"),
    ("VL015", "Hỏa tuyến", "Tuyến sinh nhiệt", "VK006 VK007 VK033 VK042 PT050"),
    ("VL016", "Băng tinh", "Tinh thể lạnh", "VK008"),
    ("VL017", "Gai", "Gai nhọn làm đầu vũ khí", "CB043 CB044 PT029"),
    ("VL018", "Bào tử", "Hạt nhỏ mang hoạt chất", "VK015 VK022 VK023 VK027"),
    ("VL019", "Keo nhớt", "Chất kết dính tự nhiên", "VK013 VK026 VK040 PT026 PT039"),
    ("VL020", "Màng cánh", "Màng mỏng và nhẹ", "CB004 CB007 VK043"),
    ("VL021", "Tinh hoa huyền thoại", "Tinh chất từ gene huyền thoại", "HY*")  # chỉ gene HY độ hiếm Huyền thoại,
]

CRAFT_FAITH = {"Thường": 0, "Ít gặp": 5, "Hiếm": 20, "Sử thi": 60, "Huyền thoại": 200}
# Lưu theo dòng để bộ xuất phát hiện được mã trang bị trùng.
RECIPES = [
    ("TB001", "WOOD 3"),
    ("TB002", "WOOD 2 STONE 2 VL003 1"),
    ("TB003", "WOOD 4 VL009 1"),
    ("TB004", "WOOD 4 VL009 2"),
    ("TB005", "STONE 6 VL012 3 VL003 1"),
    ("TB006", "WOOD 5 VL009 3 VL005 2 VL019 1"),
    ("TB007", "STONE 6 VL012 3 VL005 2"),
    ("TB008", "WOOD 6 VL013 4 VL005 3 VL016 2 VL021 1"),
    ("TB009", "VL004 10 VL007 8 VL015 6 VL012 6 VL021 3"),
    ("TB010", "STONE 3 VL012 1"),
    ("TB011", "STONE 3 VL012 2 VL006 2"),
    ("TB012", "VL007 3 VL013 1"),
    ("TB013", "VL012 3 VL017 3 VL005 2"),
    ("TB014", "VL012 6 VL007 6 VL010 3"),
    ("TB015", "VL012 3 VL008 4 VL017 1"),
    ("TB016", "VL007 10 VL004 8 VL015 6 VL021 3"),
    ("TB020", "WOOD 2 VL009 1"),
    ("TB021", "VL003 3 VL009 1"),
    ("TB022", "STONE 6 VL003 2"),
    ("TB023", "VL012 6 VL003 2 VL019 2"),
    ("TB024", "VL004 12 VL003 4 VL015 3"),
    ("TB025", "VL011 10 VL004 6 VL013 6 VL014 4 VL021 4"),
    ("TB040", "WOOD 2 VL009 1"),
    ("TB041", "VL006 3 VL003 1"),
    ("TB042", "VL012 4 VL003 1"),
    ("TB043", "VL013 5 VL012 4 VL002 3"),
    ("TB044", "VL006 8 VL013 6 VL014 4 VL021 3"),
    ("TB060", "VL007 2 VL009 1"),
    ("TB061", "VL002 3 VL020 2"),
    ("TB062", "VL008 3 VL010 2 VL005 2"),
    ("TB063", "VL013 6 VL018 3 VL016 2 VL021 1"),
    ("TB064", "VL002 10 VL015 8 VL013 6 VL021 4"),
    ("TB080", "VL003 4 VL001 2"),
    ("TB081", "VL003 8 VL001 4 VL012 4 VL006 3"),
    ("TB100", "VL012 5 VL005 2 STONE 3"),
    ("TB101", "VL012 6 STONE 4"),
    ("TB102", "VL012 8 VL007 6 VL017 4"),
    ("TB103", "VL012 6 WOOD 4 STONE 3"),
    ("TB104", "VL012 4 WOOD 5"),
    ("TB105", "VL012 5 VL011 2 WOOD 3"),
    ("TB106", "VL012 8 WOOD 6 VL007 4 VL006 3"),
    ("TB107", "WOOD 8 VL009 4"),
    ("TB108", "VL006 8 VL009 5 VL005 4"),
    ("TB109", "VL017 5 STONE 4 WOOD 3"),
    ("TB110", "VL014 10 VL012 8 VL013 4 VL021 4"),
    ("TB111", "WOOD 4 VL017 2"),
    ("TB112", "VL005 6 VL013 2 VL018 2"),
    ("TB113", "WOOD 8 VL009 6 VL012 6 VL005 4 VL019 2"),
    ("TB114", "VL007 4 VL001 2"),
]

# ---------------------------------------------------------------------------
# T34 — Hình quái lắp ghép: khung thân, nguyên tố theo bộ phận (docs/viec-can-lam/T34-quai-lap-ghep.md)
# Danh mục mảnh ghép nằm ở design/hinh-anh/manh-ghep-danh-sach.csv (kiểm tra + xuất bằng `pnpm parts`).

# Dáng cơ thể → khung. (mã dáng, khung, tên, họ chi trước, họ chi sau, biến thể, số đầu tối đa, có cổ)
# Họ chi: bi = đứng 2 chân, quad = bốn chân, arth = chân đốt, serp = trườn, amor = vô định hình.
CHASSIS = [
    ("HT039", "K1", "Đứng thẳng", "bi", "bi", "", 9, True),
    ("HT038", "K2", "Bốn chân", "quad", "quad", "", 9, True),
    ("HT052", "K2N", "Nhân mã", "bi", "quad", "centaur", 9, True),
    ("HT051", "K3", "Chân đốt", "arth", "arth", "", 2, True),
    ("HT055", "K3", "Chân đốt", "arth", "arth", "spider", 2, True),
    ("CB014", "K4", "Trườn", "serp", "", "", 9, True),
    ("HT053", "K5", "Vô định hình", "amor", "", "blob", 9, False),
    ("HT054", "K5", "Vô định hình", "amor", "", "octopus", 2, False),
]
# Cặp mảnh–khung bị cấm vì hình vô lý (chỉ áp cho mảnh do gene chọn; mảnh mặc định của khung luôn hợp lệ).
# (mẫu mã mảnh, khung, biến thể hoặc "" = mọi biến thể). Mẫu kết thúc bằng * = mọi mảnh cùng tiền tố.
PART_BANS = [
    ("back_shell", "K5", ""),
    ("back_snail", "K5", ""),
    ("back_wing_*", "K5", "blob"),
    ("tail_*", "K4", ""),
]
# Bảng quạt cổ theo số đầu: (số đầu, số đốt cổ, cỡ đầu phụ %, góc xòe °, số hàng)
NECK_FAN = [(1, 1, 100, 0, 1), (2, 1, 95, 30, 1), (3, 2, 85, 60, 1), (5, 3, 75, 120, 1), (9, 3, 65, 140, 2)]

# 9 nguyên tố: (mã, tên, nền, nhấn, phát sáng, fx)
ELEMENTS = [
    ("fire", "Lửa", "#d9482b", "#f5b83d", "#ffd27a", "tàn lửa bay lên, mép cháy"),
    ("water", "Nước", "#2f7fc4", "#5fd0d8", "#b8f2ff", "giọt rơi, bề mặt bóng"),
    ("ice", "Băng", "#a9d8ee", "#f2fbff", "#e0f7ff", "hơi lạnh, gai băng ở mép"),
    ("lightning", "Sét", "#e8c832", "#9d8cff", "#fffbe0", "tia điện nhảy giữa các điểm nhọn"),
    ("poison", "Độc", "#7b3fa0", "#8bd43a", "#c6ff6b", "bong bóng, giọt nhỏ"),
    ("acid", "Axit", "#a8b82a", "#d88a2a", "#e8ff6b", "khói bốc, vệt ăn mòn"),
    ("sound", "Âm", "#8a93a6", "#5b6fd1", "#c9d3ff", "vòng sóng lan ra"),
    ("light", "Sáng", "#e9c86a", "#fffaf0", "#ffffff", "hào quang, tia sáng"),
    ("dark", "Bóng tối", "#3a2a4a", "#14101c", "#d23b4a", "khói đen, mắt đỏ"),
]
# Bộ phận nhà của gene nguyên tố; thiếu bộ phận thì theo chuỗi dự phòng.
ELEMENT_HOMES = [("head", "Đầu"), ("torso", "Thân"), ("backShell", "Lưng-vỏ"), ("backWing", "Lưng-cánh"),
                 ("fore", "Chi trước"), ("tail", "Đuôi"), ("hind", "Chi sau")]
ELEMENT_FALLBACK = {"backShell": ["torso"], "backWing": ["backShell", "torso"], "fore": ["torso"],
                    "tail": ["backShell", "torso"], "hind": ["torso"]}
# Nguyên tố "toàn thân": mọi bộ phận chưa có nguyên tố riêng nhuốm 40%.
WHOLE_BODY_ELEMENT = ["Thân lửa sống", "Thân băng", "Thân bóng tối"]
GENE_ELEMENT = {
    # Đầu
    "Phun lửa": ("fire", "head"), "Hơi thở rồng": ("fire", "head"), "Phun nước áp lực": ("water", "head"),
    "Hơi thở băng": ("ice", "head"), "Phun độc": ("poison", "head"), "Mưa độc": ("poison", "head"),
    "Phun axit": ("acid", "head"), "Tiếng thét sóng âm": ("sound", "head"), "Ánh sáng chói": ("light", "head"),
    "Mực đen": ("dark", "head"),
    # Thân
    "Thân lửa sống": ("fire", "torso"), "Thân băng": ("ice", "torso"), "Sống ở vùng băng": ("ice", "torso"),
    "Thân bóng tối": ("dark", "torso"), "Thân pha lê": ("light", "torso"), "Máu axit": ("acid", "torso"),
    "Khí độc": ("poison", "torso"),
    # Lưng
    "Gai độc": ("poison", "backShell"), "Bìu tích điện": ("lightning", "backShell"),
    "Băng tiễn": ("ice", "backWing"), "Cầu lửa": ("fire", "backWing"), "Sét trời": ("lightning", "backWing"),
    "Lướt gió": ("sound", "backWing"),
    # Chi trước, đuôi
    "Nhựa cháy": ("fire", "fore"),
    "Nọc độc": ("poison", "tail"), "Nọc chết người": ("poison", "tail"),
    "Phóng điện": ("lightning", "tail"), "Sét sinh học": ("lightning", "tail"),
}
# Dòng gene nối tiếp gene đã phát hành: tên bậc 1 → các bậc mới (ghi cuối nhóm trong genes2.txt).
LINE_EXT = {"Thân hai đầu": ["Ba đầu", "Năm đầu"]}
# Số đầu theo gene (Chín đầu đứng riêng, chỉ boss).
HEAD_COUNT = {"Thân hai đầu": 2, "Ba đầu": 3, "Năm đầu": 5, "Chín đầu": 9}
# Gene hình đột biến (T34 mục 10.3): lặn / không di truyền.
RECESSIVE_VISUAL = ("Bạch tạng", "Hắc tố", "Ánh kim")
NOT_HERITABLE = ("Khảm hai màu",)
COLOR_MUTATION = {"Bạch tạng": "albino", "Hắc tố": "melanin", "Ánh kim": "metallic", "Khảm hai màu": "chimera2", "Dạ quang": "nightglow"}
