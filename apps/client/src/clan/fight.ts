import {auraBehind,auraFront} from "./aura.js";
import {stamp} from "./spirit.js";
import { drawCitizen,maleLook,portraitIndex,type Appearance } from "./portraits.js";
import {backdrop,warrior} from "./motion.js";
/** Chiếu một trận đánh: chạy lại đúng luật của máy chủ từ chỉ số hai bên. Người dùng ảnh nhân vật vẽ tay; thú, xác và vật gọi ra vẫn vẽ bằng nét. */
import { Battle, type BattleSetup, type Unit } from "../../../server/src/clan/battle.js";
import { ARMS, PATHS } from "../../../server/src/clan/catalog.js";
import { STEP_MS } from "../../../server/src/clan/rules.js";

/** Màu áo theo PATHS. */
const PATH_COLOR = ["#3f7fd1", "#d79a1c", "#5b6b78", "#7a3fa8", "#1f8a70", "#c9508c", "#b8602f", "#2f9fb0", "#6a8f2d", "#4f7a3a"];
const MINE = "#2f5d8c", FOE = "#a8443a", INK = "#2b2f33";
import { BattleFX } from "./battleFx.js";
import { spell, beast } from "./illustrations.js";

interface Pop { icon?: HTMLCanvasElement; x: number; y: number; text: string; color: string; size: number; age: number }
interface Beam { a: Unit; b: Unit; age: number }
export interface Show { speed: number; /** Tua tới hết trận. */ skip(): void; stop(): void }

export function watch(canvas: HTMLCanvasElement, setup: BattleSetup, team:readonly Appearance[], done: () => void): Show {

  const ctx = canvas.getContext("2d")!, b = new Battle(setup), pops: Pop[] = [], beams: Beam[] = [], old = new Map<Unit, [number, number]>(), fell = new Map<Unit, number>(), bounce = new Map<Unit, number>();
  const looks=new Map(team.map(p=>[p.id,portraitIndex(p)]));
  const effects=new BattleFX(), cast=new Map<Unit,number>(), hurt=new Map<Unit,number>();
  let elapsed=16, frame = 0, last = 0, wait = 0, ended = false, view = 1300, depth = 260, clock = 0;
  const show: Show = { speed: 1, skip: () => { while (!b.over) b.step(); note(false); finish(); }, stop: () => { ended = true; cancelAnimationFrame(frame); } };
  const finish = () => { if (ended) return; ended = true; cancelAnimationFrame(frame); draw(1); done(); };

  /** Ghi lại chuyện vừa xảy ra để vẽ. */
  function note(fx: boolean) {
    for (const u of b.units) if (u.state === 2 && !fell.has(u)) fell.set(u, clock);
    if (!fx) { pops.length = beams.length = 0; return; }
    for (const e of b.events) {
      effects.add(e,clock);
      if(e.kind==="art"||e.kind==="heal")cast.set(e.by,clock);
      if(e.kind==="hit")hurt.set(e.to,clock);
      if (e.kind === "hit" || e.kind === "miss") {
        bounce.set(e.by, clock);
        if (!e.art && e.by.f.range > 200) beams.push({ a: e.by, b: e.to, age: 0 });
        if (pops.filter((p) => p.age < 350 && p.age >= 0).length < 7) pops.push({ x: e.to.x, y: e.to.y, text: e.kind === "miss" ? "trượt" : e.n ? String(e.n) : "0", color: e.kind === "miss" || !e.n ? "#7b8580" : e.to.side ? "#c2571a" : "#b3261e", size: e.art ? 15 : 12, age: 0 });
      } else if (e.kind === "art" && e.art && !pops.some((p) => p.age < -400 + 250 && p.size === 16) && pops.filter((p) => p.size === 16).length < 3) pops.push({ x: e.by.x, y: e.by.y - 260, text: e.art.name, icon: spell(e.art), color: tint(e.by), size: 16, age: -400 });
      else if (e.kind === "heal" && e.n) pops.push({ x: e.to.x, y: e.to.y, text: `+${e.n}`, color: "#1a7f4b", size: 13, age: 0 });
    }
  }
  function loop(at: number) {
    const dt = Math.min(100, last ? at - last : 16) * show.speed; elapsed=dt/show.speed; last = at; wait += dt; clock += dt;
    while (wait >= STEP_MS && !b.over) { wait -= STEP_MS; for (const u of b.units) { const prev = old.get(u); if (prev) {prev[0]=u.x; prev[1]=u.y;} else old.set(u,[u.x,u.y]); } b.step(); note(true); }
    for (const list of [pops, beams] as { age: number }[][]) { for (const p of list) p.age += dt; for (let i = list.length - 1; i >= 0; i--) if (list[i]!.age > (list === beams ? 340 : 900)) list.splice(i, 1); }
    draw(Math.min(1,wait / STEP_MS));
    if (b.over && clock > 0 && wait > 700) return finish();
    frame = requestAnimationFrame(loop);
  }

  function draw(part: number) {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky=h*.30; if(!backdrop(ctx,w,h)){ctx.fillStyle="#92b6ab";ctx.fillRect(0,0,w,h);}
    // Khung hình ôm vừa những người còn đánh, đổi từ từ cho đỡ giật.
    let far = 160, deep = 170; for (const u of b.units) if (u.state === 0) { far = Math.max(far, Math.abs(u.x)); deep = Math.max(deep, Math.abs(u.y)); }
    view += (far + 170 - view) * (1-Math.exp(-elapsed/270)); depth += (deep - depth) * (1-Math.exp(-elapsed/200));
    const k = w / 2 / view, tall = (h - sky - 60) / 2, ky = Math.min(k * 1.15, tall / (depth + 60)), size = Math.max(0.55, Math.min(1.6, k * 2.15, h / 550)), mid = sky + 40 + tall;
    const spot = (u: Unit): [number, number] => { const p = old.get(u) ?? [u.x, u.y]; return [w / 2 + (p[0] + (u.x - p[0]) * part) * k, mid + (p[1] + (u.y - p[1]) * part) * ky]; };
    const list = b.units.filter((u) => u.state !== 1).map((u) => ({ u, at: spot(u) })).sort((a, z) => (a.u.state === 2 ? -1 : 0) - (z.u.state === 2 ? -1 : 0) || a.at[1] - z.at[1]);
    for (const { u, at } of list) body(u, at[0], at[1], size);
    for (const l of beams) {
      const [x,y]=spot(l.a),[u,v]=spot(l.b),t=l.age/340;
      const q=Math.min(1,t*1.35),angle=Math.atan2(v-y,u-x);
      stamp(ctx,6,x+(u-x)*q,y+(v-y)*q-20*size,68*size,42*size,angle,Math.sin(Math.PI*t));
    }
    ctx.globalAlpha=1; effects.draw(ctx,spot,size,clock);
    for(const {u,at} of list)if(!fell.has(u))health(u,at[0],at[1],size);
    ctx.textAlign = "center";
    for (const p of pops) { if (p.age < -400) continue; const t = Math.max(0, p.age) / 900; ctx.globalAlpha = 1 - t * t; ctx.font = `800 ${p.size}px "Nunito","Segoe UI",system-ui,sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = "#fffdf6"; const x = Math.max(40, Math.min(w - 40, w / 2 + p.x * k)), y = Math.max(16, mid + p.y * ky - 46 * size - t * 22); if (p.icon) {
        const offset = ctx.measureText(p.text).width / 2;
        ctx.drawImage(p.icon, x - offset >= 27 ? x - offset - 26 : x + offset + 2, Math.max(0, y - 19), 23, 23);
      }
      ctx.strokeText(p.text, x, y); ctx.fillStyle = p.color; ctx.fillText(p.text, x, y); }
    ctx.globalAlpha = 1;
  }
  const tint = (u: Unit) => u.f.path >= 0 ? PATH_COLOR[u.f.path]! : u.kind === "corpse" ? "#5f6f52" : u.side ? FOE : MINE;
  function body(u: Unit, x: number, y: number, s: number) {
    const dir = u.side ? -1 : 1, dead = fell.get(u), swing = Math.sin(Math.PI*Math.max(0,1-(clock-(bounce.get(u)??-1e9))/360)), p = old.get(u), moving = !!p && (p[0] !== u.x || p[1] !== u.y), step = moving ? Math.sin(clock / 70 + u.at) : 0, color = tint(u);
    ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (dead !== undefined) { ctx.globalAlpha = Math.max(0.25, 1 - (clock - dead) / 4000); ctx.rotate((u.f.beast ? -Math.PI : -Math.PI / 2) * Math.min(1, (clock - dead) / 250)); } else { ctx.globalAlpha = u.hidden ? 0.35 : 1; ctx.fillStyle = "#1d3a4030"; ctx.beginPath(); ctx.ellipse(0, 1, 11, 3.5, 0, 0, 7); ctx.fill(); }
    const line = (...n: number[]) => { ctx.beginPath(); ctx.moveTo(n[0]!, n[1]!); for (let i = 2; i < n.length; i += 2) ctx.lineTo(n[i]!, n[i + 1]!); ctx.stroke(); };
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    const active=dead===undefined&&u.kind==="man"&&!u.f.beast&&u.f.realm>0;
    const phase=clock/550+u.at;
    const look=u.side===0?looks.get(u.f.id):undefined;
    // Mẫu diễn võ của địch là nam nên pháp thân cũng là nam.
    if(active)auraBehind(ctx,u.f.realm,u.f.path,look===undefined||maleLook(look),phase);
    ctx.save();
    const attack=clock-(bounce.get(u)??-1e9), magic=clock-(cast.get(u)??-1e9), recoil=clock-(hurt.get(u)??-1e9);
    if(u.kind==="man"&&!u.f.beast&&(look!==undefined
      ? drawCitizen(ctx,look,clock,moving,attack,magic,recoil,color,ARMS[u.f.arm]??"",!active)
      : warrior(ctx,u.f.id||u.at+u.side,clock,moving,attack,magic,recoil,color))){
      // Tướng địch không có hồ sơ dân cư mới dùng mẫu diễn võ.
    } else if (u.f.beast && beast(u.f.name)) {
      const w = u.f.name === "Hổ Vương" ? 84 : /Gấu|Hổ|Vượn/.test(u.f.name) ? 62 : 50;
      ctx.translate(swing * 7, -Math.abs(step)*2);
      ctx.rotate(step*.035);
      ctx.drawImage(beast(u.f.name)!, -w/2, -w*.86, w, w*.9);
    } else if (u.f.beast) {
      ctx.translate(swing * 6, 0); line(-10, -11, -12 + step * 4, 0); line(-7, -11, -7 - step * 4, 0); line(8, -11, 7 + step * 4, 0); line(10, -11, 12 - step * 4, 0); line(-12, -13, -19, -19);
      ctx.strokeStyle = color; ctx.lineWidth = 9; line(-9, -14, 9, -14); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(15, -19, 6, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; line(12, -24, 11, -29); line(17, -24, 19, -29); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(17, -20, 1.5, 0, 7); ctx.fill();
    } else {
      line(0, -13, -4 - step * 4, 0); line(0, -13, 4 + step * 4, 0); ctx.strokeStyle = color; ctx.lineWidth = 6; line(0, -14, 0, -25); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.fillStyle = "#fbe7cf"; ctx.beginPath(); ctx.arc(0, -33, 6.5, 0, 7); ctx.fill(); ctx.stroke();
      const hand = 9 + swing * 7; line(0, -23, -7, -16); line(0, -23, hand, -21); ctx.strokeStyle = "#6f5a3c"; ctx.lineWidth = 2.4; const arm = ARMS[u.f.arm], way = u.f.path >= 0 ? PATHS[u.f.path] : "";
      if (u.kind === "corpse") { ctx.strokeStyle = "#7f9a63"; line(0, -23, 11, -25); }
      else if (arm === "Giáo") line(hand - 12, -17, hand + 16, -24); else if (arm === "Cung" || way === "Âm Luật") { ctx.beginPath(); ctx.arc(hand - 2, -21, 8, -1.3, 1.3); ctx.stroke(); }
      else if (arm === "Khiên") { ctx.fillStyle = "#c49a4a"; ctx.beginPath(); ctx.ellipse(hand, -19, 4.5, 8, 0, 0, 7); ctx.fill(); ctx.stroke(); } else if (way === "Kiếm" || arm === "Đao" || arm === "Kỵ binh") { ctx.strokeStyle = "#8fa3b0"; line(hand, -21, hand + 11, -31 + swing * 14); }
      else if (way && way !== "Thể") { line(hand, -10, hand, -34); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(hand, -36, 3.2, 0, 7); ctx.fill(); }
    }
    ctx.restore();
    if(active)auraFront(ctx,u.f.realm,phase);
    ctx.restore();
  }
  function health(u:Unit,x:number,y:number,s:number){
    const bar = 22 * s, top = y - (u.f.beast ? (u.f.name === "Hổ Vương" ? 76 : 56) : u.kind === "man" ? 64 : 46) * s; ctx.fillStyle = "#26343b66"; ctx.fillRect(x - bar / 2, top, bar, 3.5); ctx.fillStyle = u.side ? "#cf4a35" : "#2f9e62"; ctx.fillRect(x - bar / 2, top, bar * (u.hp / u.max), 3.5); if (u.shield > 0) { ctx.fillStyle = "#f0b73a"; ctx.fillRect(x - bar / 2, top - 2.5, bar * Math.min(1, u.shield / u.max), 2); }
    if (u.stun > b.now) { ctx.fillStyle = "#8a5a00"; ctx.font = "700 11px system-ui"; ctx.textAlign = "center"; ctx.fillText("choáng", x, top - 5); }
  }
  frame = requestAnimationFrame(loop); return show;
}
/** Đánh thử nhiều lần ngay trên máy người chơi: % thắng và số người trung bình phải lui hoặc gục. */
export async function odds(setup: BattleSetup, times = 20, current = () => true): Promise<{ win: number; hurt: number; fallen: number }> {
  let win = 0, hurt = 0, fallen = 0;
  for (let k = 1; k <= times; k++) { if (!current()) break; if (k%2===0) await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve())); const x = new Battle({ ...setup, seed: k * 7919 }); while (!x.over) x.step(); const r = x.result(); if (r.win) win++; for (const s of r.mine) if (s === 1) hurt++; else if (s === 2) fallen++; }
  return { win: Math.round((win * 100) / times), hurt: hurt / times, fallen: fallen / times };
}
