/** Đo với pnpm dev:client đang chạy. PWPATH trỏ tới bản playwright-core có sẵn trên máy. */
const { chromium } = require(process.env.PWPATH || "playwright-core");
const assert = require("node:assert/strict");

async function measure(browser, style) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 2 });
  await page.addInitScript(value => localStorage.setItem("game-art", value), style);
  // Chỉ mở quyền đo trong trang thử do Playwright tải, không thêm biến toàn cục vào game.
  await page.route("**/src/population-demo.ts*", async route => {
    const response = await route.fetch();
    const body = await response.text() + "\nwindow.bench={app,population,makePopulation,SPECIMENS};";
    await route.fulfill({ response, body });
  });
  await page.goto(process.env.DEMO_URL || "http://localhost:5173/?demo=1");
  await page.waitForFunction(() => window.bench);
  const result = await page.evaluate(async () => {
    const { app, population, makePopulation, SPECIMENS } = window.bench;
    app.stop();
    const median = a => a.sort((x,y) => x-y)[a.length >> 1];
    const units = makePopulation(SPECIMENS.length);
    units.forEach((u,i) => {
      u.genes = ["HT001","CB001","CB002","CB003",...SPECIMENS[i].codes].map(code => ({code,tier:1,hidden:false}));
      u.equip = SPECIMENS[i].equip || [];
    });
    population.setView({x:-50,y:-50,width:1100,height:760},1);
    population.setPopulation(units);
    const times = {};
    for (const action of ["rest","fight"]) {
      population.setAction(action);
      population.plan();
      const samples = [];
      for (let pass=0;pass<4;pass++) {
        for (const key of population.descriptions.keys()) {
          const start = performance.now();
          const image = await population.bake(key);
          if (pass) samples.push(performance.now()-start);
          image.texture.destroy(true);
        }
      }
      if (samples.length !== SPECIMENS.length * 3) throw Error("Thiếu mẫu đo texture");
      times[action] = median(samples);
    }
    population.setAction("rest");
    population.setPopulation(makePopulation(500));
    population.setView({x:-25,y:-25,width:1600,height:1000},.65);
    const fps = [];
    for (let pass=0;pass<4;pass++) {
      const start = performance.now();
      let frames = 0;
      do {
        await new Promise(requestAnimationFrame);
        population.animate(16);
        population.render();
        app.render();
        frames++;
      } while (performance.now()-start < 1100);
      if (pass) fps.push(frames*1000/(performance.now()-start));
    }
    return {...times, fps:median(fps), stats:population.stats};
  });
  await page.close();
  assert.match(result.stats,/đang thấy 500/);
  console.log(style,result);
  return result;
}

(async () => {
  const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
  try {
    const before = await measure(browser,"anime");
    const after = await measure(browser,"minhhoa");
    assert.ok(Math.max(after.rest,after.fight)<=4,"Trung vị dựng texture vượt 4 ms");
    assert.ok(after.fps>=before.fps*.9,"FPS giảm quá 10%");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
