// Đóng gói trang xem thử thành một tệp có thể mở ngoại tuyến.
import {build} from "vite";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL(".",import.meta.url));
const result=await build({root,configFile:false,build:{write:false,lib:{entry:root+"src/clan/preview.ts",formats:["iife"],name:"DienVo"}}});
const code=result[0].output[0].code;
const html=readFileSync(root+"dien-vo.html","utf8").replace(/<script type="module".*?<\/script>/,()=>"<script>"+code+"</script>");
for(const dir of ["dist","../../artifacts"]){
  mkdirSync(root+dir,{recursive:true});writeFileSync(root+dir+"/dien-vo.html",html);
}
