import type { Fighter } from "./battle.js";

// Thứ tự khớp bốn bảng hình. Mỗi ải có hai loài trong đội địch.
export const MONSTERS = [
  "Sói xám","Lợn rừng","Vượn núi","Gấu đen","Hổ vằn",
  "Hỏa hồ","Dã ngưu","Linh lộc","Lửng vàng","Miêu tuyết",
  "Xuyên sơn giáp","Nhím huyết","Tê giác đá","Linh cẩu","Kim ưng",
  "Cổ thụ tinh","Nấm quỷ","Đường lang","Nhện rừng","Xích ngô công",
  "Thanh xà","Lam quy","Cự oa","Báo giác","Bạch hổ",
  "Sài lang sa mạc","Lạc đà song phong","Linh dương","Miêu cát","Hồ tai lớn",
  "Huyết hạt","Hổ mang","Kim giáp trùng","Kền kền","Giun cát",
  "Dung nham nhân","Hỏa tích","Hỏa ưng","Viêm sư","Xích ngưu",
  "Cốt ngạc","Độc tích","Tiên nhân chưởng","Khuyển đồng","Sư ưng",
  "Hồng tinh nhện","Dơi lửa","Thiết giáp thú","Liệt mã","Viêm long",
  "Hải giao","Long lý","Cự giải","Hải mã","Tử mặc ngư",
  "Kỳ giông hồng","Ma đuối","Lam ngạc","Độc giác kình","Hải ly",
  "Băng lang","Tuyết báo","Bạch hùng","Tuyết cú","Băng điểu",
  "Ma mút","Ngưu tuyết","Lam lộc","Cự nhân băng","Tuyết hồ",
  "Tinh quy","Vũ xà","Tuyết viên","Hải cẩu","Thủy long",
  "Báo ma","Cốt lang","U khuyển","Minh mã","Quỷ dơi",
  "Nhện tím","Độc thiềm","Quỷ hỏa","Oán mộc","Đèn ma",
  "Ôn thử","Hắc nha","Bướm đêm","Gai quỷ","Độc dịch",
  "Song đầu xà","Ngưu ma","Độc nhãn","Dực quỷ","U hồn",
  "Thôn hồn ngư","Cốt lộc","Độc long","Cửu vĩ hồ","Hắc long"
];
export const REGIONS = ["Sơn lâm","Hỏa mạc","Băng hải","U minh"];
const roles = [
  "Kích công","Thiết giáp","Nhanh nhẹn","Sinh lực","Xuyên giáp"
];
const profiles = [
  "2013041324411201342041300",
  "2322204143112004141202130",
  "0212432143221223131342230",
  "0423243434224134010341200"
];
export const roleOf = (id:number) => Number(profiles[Math.floor(id/25)]![id%25]);
export const roleText = (id:number) => roles[roleOf(id)]!;
// Tạo khác biệt khi đánh, giữ nguyên số quân và mốc sức mạnh của từng ải.
export function specialize(f:Fighter,id:number) {
  id%=MONSTERS.length;
  f.name=MONSTERS[id]!; f.beast=true;
  const scale=(n:number,p:number)=>Math.max(1,Math.floor((n*p+50)/100));
  switch(roleOf(id)){
    case 0: f.atk=scale(f.atk,112); f.hp=scale(f.hp,90); break;
    case 1: f.def=scale(f.def,120); f.haste-=8; break;
    case 2: f.haste+=12; f.run=scale(f.run,115); f.def=scale(f.def,88); break;
    case 3: f.hp=scale(f.hp,115); f.atk=scale(f.atk,90); break;
    case 4: f.pierce+=12; f.hp=scale(f.hp,94); break;
  }
}
