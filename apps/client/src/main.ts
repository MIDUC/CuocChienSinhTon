import { Application } from "pixi.js";
import { TICK_MS } from "@gameque/shared";
import { drawStickman } from "./stickman.js";

const app = new Application();
await app.init({ resizeTo: window, background: "#1b1d22", antialias: true });
document.body.appendChild(app.canvas);

const man = drawStickman({ color: 0xf2f2f2, width: 3, headRadius: 10 });
man.position.set(app.screen.width / 2, app.screen.height / 2);
app.stage.addChild(man);

let t = 0;
app.ticker.add((tk) => {
  t += tk.deltaMS;
  man.y = app.screen.height / 2 + Math.sin(t / 300) * 3; // chỉ là hoạt ảnh hiển thị, không phải logic game
});

console.log("GameQue client, 1 nhịp =", TICK_MS / 60000, "phút");
