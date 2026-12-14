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
BUILDINGS=[[f"CT{i+1:03d}",n,t,r,"Quay vé 1000đ / sự kiện / ải","Đề xuất"] for i,(n,t,r) in enumerate(_B)]
POOLS=[
["10đ",10,"Tăng tốc ngắn (tua 6–12 nhịp)","Tăng tốc","40%","EV điểm thụ động phải < 10đ"],
["10đ",10,"Thức ăn","Tiêu hao","30%",""],
["10đ",10,"Mẫu gene Thường","Gene","22%",""],
["10đ",10,"Vé thách đấu","Vé","8%","Hiếm của bể; bảo hiểm sau 10 lần"],
["100đ",100,"Tăng tốc dài (tua 72 nhịp hoặc ×2/×3 trong 1 giờ)","Tăng tốc","35%","EV điểm thụ động phải < 100đ"],
["100đ",100,"Mẫu gene Hiếm","Gene","25%",""],
["100đ",100,"Công trình thường","Công trình","20%",""],
["100đ",100,"Hồi sinh","Vật phẩm","12%",""],
["100đ",100,"Ô tài nguyên","Lãnh thổ","8%","Hiếm của bể; bảo hiểm sau 20 lần"],
["1000đ",1000,"Mẫu gene Sử thi","Gene","45%",""],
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
("DONG_CO","Đồng cỏ",20,{"CO":(400,30),"NUOC":(100,10),"SANG":(200,200)}),
("RUNG","Rừng",16,{"CO":(600,40),"NUOC":(100,10),"SANG":(100,100)}),
("NUI_DA","Núi đá",12,{"DA":(500,25),"SANG":(200,200)}),
("HO","Hồ nước",10,{"NUOC":(600,50),"CO":(100,10),"SANG":(200,200)}),
("SA_MAC","Sa mạc",10,{"DA":(200,10),"SANG":(400,400)}),
]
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
# (mã, tên, gene mở (một trong), kiểu, tầm ô, sức % ATK hoặc MAG, loại vat/phep, cần tay, số mục tiêu, hiệu ứng (loại, tỉ lệ ‰, số lượt) hoặc None)
# kiểu: gan = phải áp sát · xa = bắn/ném/phun khi khoảng cách ≤ tầm · lao = có cánh lao xuống từ trên cao, bất kể khoảng cách
# hiệu ứng: doc (mất máu theo TOX mỗi lượt), bong (bỏng), mau (chảy máu), choang (mất lượt), troi (bị trói, mất lượt), giap (giảm 30% phòng thủ)
ATTACKS=[
 ("DANH","Đấm, đá","", "gan",1,100,"vat",False,1,None),
 ("CAN","Cắn","CB023 CB024 CB025 TC007 TC008","gan",1,115,"vat",False,1,("mau",300,2)),
 ("VUOT","Cào vuốt","CB036 CB037 CB038","gan",1,120,"vat",False,1,("mau",400,2)),
 ("HUC","Húc sừng","CB020 CB021 CB022 TC009 TC046","gan",1,125,"vat",False,1,("choang",150,1)),
 ("MO","Mổ","CB028","gan",1,110,"vat",False,1,None),
 ("DA","Đá xoáy","TC005 TC006","gan",1,110,"vat",False,1,None),
 ("DUOI","Quật đuôi","CB017 CB019 TC011","gan",2,95,"vat",False,2,None),
 ("XUCTU","Quất xúc tu","CB047 CB048","gan",2,105,"vat",False,1,("troi",200,1)),
 ("SIET","Siết chặt","TC036","gan",1,110,"vat",False,1,("troi",500,1)),
 ("NOC","Chích nọc độc","VK001 VK002","gan",1,90,"vat",False,1,("doc",1000,3)),
 ("NOCTE","Nọc tê liệt","VK037","gan",1,80,"vat",False,1,("choang",400,1)),
 ("KHIDOC","Xả khí độc","VK014","gan",1,60,"vat",False,3,("doc",1000,2)),
 ("GAY","Gậy, đá cầm tay","TT011","gan",1,125,"vat",True,1,None),
 ("VUKHI","Vũ khí thô","TT012","gan",1,155,"vat",True,1,("mau",300,2)),
 ("NEMDA","Ném đá","TC012","xa",3,65,"vat",True,1,None),
 ("NEMLAO","Ném lao","TC013","xa",5,80,"vat",True,1,None),
 ("CUNG","Bắn cung","TT052","xa",5,95,"vat",True,1,None),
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
