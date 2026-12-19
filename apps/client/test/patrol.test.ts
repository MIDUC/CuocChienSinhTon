import { expect, it } from "vitest";
import { GRID, landform } from "@gameque/shared";
import { patrol, patrolPose } from "../src/render/patrol.js";

it("chân ở bên trong hình thoi suốt tuyến kể cả tổ sát bốn mép",()=>{
  const occupied=new Int32Array(GRID*GRID);
  const terrain=landform("NUI_DA",5);
  let walking=0;
  for(let id=1;id<=500;id++){
    const nest:[number,number]|undefined=id%5===0?undefined:[id%2?.5:GRID-.5,id%4<2?.5:GRID-.5];
    const {i,j,level,motion}=patrol(id,terrain,occupied,nest);
    if(motion.dx)walking++;
    for(const time of [0,2000,4000,6000,8000]){
      const pose=patrolPose(motion,time);
      const x=(i-j)/GRID+pose.x,y=(i+j)/GRID-1+pose.y;
      expect(Math.abs(x)+Math.abs(y)).toBeLessThan(.71);
      const col=Math.floor((1+y+x)*GRID/2),row=Math.floor((1+y-x)*GRID/2);
      expect(terrain.level[row*GRID+col]).toBe(level);
    }
  }
  expect(walking).toBeGreaterThan(200);
});
it("đi hai chiều, dừng cúi đầu và quan sát mà không đổi ô",()=>{
  const path={dx:.2,dy:-.2,duration:10000,phase:0};
  const at=(t:number)=>patrolPose(path,t);
  expect(at(1000).x).toBeGreaterThan(at(0).x);
  expect(at(6000).facing).toBe(-1);
  expect(at(4100).stretch).toBeLessThan(1);
  expect(at(9100).stretch).toBeGreaterThan(1);
  expect(at(10000)).toEqual(at(0));
});
