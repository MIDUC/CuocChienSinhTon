if(new URLSearchParams(location.search).has("demo"))await import("./population-demo.js");
else await import("./game.js");
export {};
if(import.meta.env.PROD&&"serviceWorker"in navigator){const{Capacitor}=await import("@capacitor/core");if(!Capacitor.isNativePlatform())void navigator.serviceWorker.register("/sw.js");}
