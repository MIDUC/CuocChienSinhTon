/** Chạy pnpm exec tsx tools/so-sanh-anime.ts để cập nhật trang so sánh độc lập. */
import { writeFileSync } from "node:fs";
import { COLOR_PALETTE, composeVisual, effectiveGenes, gene, type VisualDef } from "../packages/shared/src/index.js";
import { config } from "../apps/server/src/config.js";
import { SPECIMENS } from "../apps/client/src/specimens.js";
import { stickmanSvg } from "../apps/client/src/render/svg.js";
import visualsJson from "../config/visuals.json" with { type:"json" };

const visuals = new Map((visualsJson as VisualDef[]).map(v=>[v.code,v]));
const rows=SPECIMENS.map(({name,codes,equip},n)=>{
  const active=effectiveGenes(config,["HT001","CB001","CB002","CB003",...codes].map(code=>({code,tier:1,hidden:false})));
  const v=composeVisual(active.map(g=>({code:g.code,rarity:gene(config,g.code).rarity})),visuals,[4,100,100,0],equip);
  const palette={line:COLOR_PALETTE[active.find(g=>COLOR_PALETTE[g.code])?.code??"NH001"]!};
  const columns=(["phac","low","mid","high"] as const).map(level=>{
    const svg=stickmanSvg(v,{palette,style:level==="phac"?"phac":"anime",detail:level==="phac"?undefined:level,
      size:200,portrait:true,id:"m"+n+level,mood:"happy"});
    return "<div>"+svg+"</div>";
  });
  return `<article><h2><small>${String(n+1).padStart(2,"0")}</small>${name}</h2>${columns.join("")}</article>`;
});
const html=`<!doctype html><html lang="vi"><meta charset="utf-8"><title>Sổ hình • GameQue</title>
<style>
body{margin:0 auto;padding:35px 38px 60px;max-width:1080px;background:#f4f2eb;color:#21384a;font:16px system-ui}
header,article{display:grid;grid-template-columns:1.25fr repeat(4,1fr);align-items:center;text-align:center}
header{background:#20394b;color:white;position:sticky;top:0;padding:14px 0;border-radius:14px;z-index:1}
article{margin:9px 0;background:#fffefa;border-radius:15px;border:1px solid #e8e3d9}
article>div+div{background:#edf6f3}article>div:last-child{border-radius:0 15px 15px 0;background:#e2f1ed}
h1{font-size:38px;letter-spacing:-1px;margin:8px 0 24px}h2{text-align:left;padding-left:23px;font-size:18px}
small,b{display:block;color:#198074;font-weight:700;letter-spacing:2px;margin-bottom:6px}svg{width:96%;height:182px;margin:8px auto;display:block}
</style><b>GAMEQUE　 /　 SỔ HÌNH　 32</b><h1>24 sinh vật · Từ nét phác đến anime</h1>
<header><strong>Mẫu gene</strong><span>Nét phác</span><span>Anime · Thấp</span><span>Anime · Vừa</span><span>Anime · Cao</span></header>
${rows.join("\n")}</html>`;
writeFileSync(new URL("../design/hinh-anh/so-sanh-anime.html",import.meta.url),html);

