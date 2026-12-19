/** Giá trị anime cũ vẫn mở đúng kiểu Chibi của bản T32. */
export const artNames={minhhoa:"Anime ngầu",anime:"Chibi",phac:"Nét phác"};
export function artStyle():keyof typeof artNames {
  const value=typeof localStorage!=="undefined"&&localStorage.getItem("game-art");
  return value==="phac"||value==="anime"?value:"minhhoa";
}

export function toggleArt(){
  const next={minhhoa:"anime",anime:"phac",phac:"minhhoa"};
  localStorage.setItem("game-art",next[artStyle()]);
}

export function unitMood(u:{hp:number;maxHp?:number;hunger:number}){
  // Chỉ buồn khi đói hoặc mất quá nửa máu; trầy xước nhẹ sau trận vẫn vui, để bản đồ không toàn mặt buồn.
  return u.hunger>0 || u.hp*2<(u.maxHp??u.hp) ? "sad" : "happy";
}
