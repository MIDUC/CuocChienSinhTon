/** Chỉ lưu cách hiển thị trên máy, độc lập với tài khoản và mô phỏng. */
export function artStyle(): "anime"|"phac" {
  return typeof localStorage!=="undefined" && localStorage.getItem("game-art")==="phac"?"phac":"anime";
}

export function toggleArt(){
  localStorage.setItem("game-art",artStyle()==="anime"?"phac":"anime");
}

export function unitMood(u:{hp:number;maxHp?:number;hunger:number}){
  // Chỉ buồn khi đói hoặc mất quá nửa máu; trầy xước nhẹ sau trận vẫn vui, để bản đồ không toàn mặt buồn.
  return u.hunger>0 || u.hp*2<(u.maxHp??u.hp) ? "sad" : "happy";
}
