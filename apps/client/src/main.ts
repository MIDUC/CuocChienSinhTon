const page=new URLSearchParams(location.search);
if(page.has("thu-loai"))await import("./try-species.js");
else if(page.has("demo"))await import("./population-demo.js");
else if(page.has("sinh-vat"))await import("./game.js");
else if(page.has("choi-thu"))await import("./tribe/thu.js");
else await import("./tribe/entry.js");
export {};
if(import.meta.env.PROD&&"serviceWorker"in navigator){const{Capacitor}=await import("@capacitor/core");if(!Capacitor.isNativePlatform())void navigator.serviceWorker.register("/sw.js");}
