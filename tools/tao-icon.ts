/** Một nguồn vector cho biểu tượng Web/Android/iOS; chuyển PNG để có cỡ native sắc nét. */
import { Resvg } from "@resvg/resvg-js";
import { readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync } from "node:fs";
import { join } from "node:path";
const root=join(import.meta.dirname,".."),client=join(root,"apps/client"),svg=readFileSync(join(client,"public/icon.svg"),"utf8");
const png=(file:string,size:number,source=svg)=>writeFileSync(file,new Resvg(source,{fitTo:{mode:"width",value:size},background:"#eae8d9",font:{loadSystemFonts:false}}).render().asPng());
const splash=(file:string)=>{const old=readFileSync(file),w=old.readUInt32BE(16),h=old.readUInt32BE(20),boxW=1600,boxH=1600*h/w;const source=svg.replace('viewBox="0 0 512 512"',`viewBox="${256-boxW/2} ${256-boxH/2} ${boxW} ${boxH}"`);png(file,w,source);};
for(const size of [180,192,512])png(join(client,`public/icon-${size}.png`),size);
const android=join(client,"android/app/src/main/res");
if(existsSync(android))for(const[dpi,size]of [["mdpi",48],["hdpi",72],["xhdpi",96],["xxhdpi",144],["xxxhdpi",192]]as const){
  const dir=join(android,`mipmap-${dpi}`);mkdirSync(dir,{recursive:true});png(join(dir,"ic_launcher.png"),size);png(join(dir,"ic_launcher_round.png"),size);
  const inset=svg.replace('viewBox="0 0 512 512"','viewBox="-128 -128 768 768"');png(join(dir,"ic_launcher_foreground.png"),Math.round(size*2.25),inset);
}
const ios=join(client,"ios/App/App/Assets.xcassets/AppIcon.appiconset");if(existsSync(ios))png(join(ios,"AppIcon-512@2x.png"),1024);
if(existsSync(android))for(const dir of readdirSync(android)){const file=join(android,dir,"splash.png");if(existsSync(file))splash(file);}
const iosSplash=join(client,"ios/App/App/Assets.xcassets/Splash.imageset");if(existsSync(iosSplash))for(const file of readdirSync(iosSplash).filter((s)=>s.endsWith(".png")))splash(join(iosSplash,file));
console.log("Đã xuất biểu tượng Web, Android và iOS từ icon.svg.");
