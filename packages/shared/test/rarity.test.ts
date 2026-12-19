import { expect, it } from "vitest";
import { composeVisual } from "../src/visual.js";

it("độ hiếm cao nhất không phụ thuộc thứ tự hoặc hình gene",()=>{
  const genes=[{code:"A",rarity:"Sử thi"},{code:"B",rarity:"Huyền thoại"}];
  const draw=()=>composeVisual(genes,new Map(),[0,100,100,0]);
  expect(draw().highestRarity).toBe("Huyền thoại");
  expect(draw()).toEqual(draw());
  genes.reverse();
  expect(draw().highestRarity).toBe("Huyền thoại");
});

it("nhận ra bề mặt nhớt dù PT026 không có hình riêng",()=>{
  expect(composeVisual([{code:"PT026",rarity:"Thường"}],new Map()).slippery).toBe(true);
  expect(composeVisual([],new Map()).slippery).toBe(false);
});
