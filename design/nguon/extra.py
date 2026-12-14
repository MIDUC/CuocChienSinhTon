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
