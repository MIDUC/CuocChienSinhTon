// Chỉ lưu giao diện tĩnh. Tiến trình và phiên luôn lấy từ máy chủ.
const CACHE="gameque-shell-v1";
self.addEventListener("install",(e)=>{e.waitUntil(caches.open(CACHE).then((c)=>c.addAll(["/","/icon.svg","/manifest.webmanifest"])));});
self.addEventListener("activate",(e)=>{e.waitUntil(caches.keys().then((keys)=>Promise.all(keys.filter((k)=>k.startsWith("gameque-shell-")&&k!==CACHE).map((k)=>caches.delete(k)))));});
self.addEventListener("fetch",(e)=>{
  const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==self.location.origin||u.pathname.startsWith("/api/")||u.pathname==="/health")return;
  if(e.request.mode==="navigate"){e.respondWith(fetch(e.request).then((r)=>{if(r.ok){const copy=r.clone();void caches.open(CACHE).then((c)=>c.put("/",copy));}return r;}).catch(()=>caches.match("/").then((r)=>r??new Response("Cần kết nối mạng để vào game.",{status:503}))));return;}
  if(u.pathname.startsWith("/assets/")||u.pathname==="/icon.svg")e.respondWith(caches.match(e.request).then((cached)=>cached??fetch(e.request).then((r)=>{if(r.ok){const copy=r.clone();void caches.open(CACHE).then((c)=>c.put(e.request,copy));}return r;})));
});
