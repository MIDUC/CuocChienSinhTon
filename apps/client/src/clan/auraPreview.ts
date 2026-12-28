import {PATHS,REALMS} from "../../../server/src/clan/catalog.js";
import {drawCitizen,loadPortraits} from "./portraits.js";
import {auraBehind,auraFront} from "./aura.js";

const way=document.querySelector<HTMLSelectElement>("#way")!;
const sex=document.querySelector<HTMLSelectElement>("#sex")!;
const level=document.querySelector<HTMLSelectElement>("#level")!;
PATHS.forEach((p,i)=>way.add(new Option(p,String(i))));
way.value="1";
const cells=[...REALMS.slice(1),...PATHS].map((title,i)=>{
  const figure=document.createElement("figure"),canvas=document.createElement("canvas");
  canvas.width=320;canvas.height=416;
  figure.append(canvas,title);
  document.getElementById(i<5?"realms":"paths")!.append(figure);
  return canvas.getContext("2d")!;
});
function frame(t:number){
  const male=sex.value==="1";
  cells.forEach((c,i)=>{
    const realm=i<5?i+1:Number(level.value),path=i<5?Number(way.value):i-5;
    c.setTransform(4,0,0,4,160,384);c.clearRect(-40,-96,80,104);
    auraBehind(c,realm,path,male,t/550);
    c.save();drawCitizen(c,(male?0:5)+i%4,t,false,2000,2000,2000,"", "",false);c.restore();
    auraFront(c,realm,t/550);
  });
  requestAnimationFrame(frame);
}
void loadPortraits().then(()=>requestAnimationFrame(frame));
