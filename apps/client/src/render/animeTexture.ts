/** Hai mức dùng trên sprite chỉ có nhóm biến đổi và đường tô phẳng.
 * Vẽ trực tiếp các đường này, tránh giải mã một tệp ảnh cho từng tổ hợp gene. */
export function paintAnime(ctx:CanvasRenderingContext2D,svg:string){
  const root=new DOMParser().parseFromString(svg,"image/svg+xml").documentElement as unknown as SVGSVGElement;
  const box=root.viewBox.baseVal;
  const scale=Math.min(ctx.canvas.width/box.width,ctx.canvas.height/box.height);
  ctx.translate((ctx.canvas.width-box.width*scale)/2,(ctx.canvas.height-box.height*scale)/2);
  ctx.scale(scale,scale);
  ctx.translate(-box.x,-box.y);
  ctx.lineJoin="round";
  ctx.lineCap="round";
  const outline=root.getAttribute("stroke")!;
  const width=Number(root.getAttribute("stroke-width"));
  function draw(group:Element){
    for(const child of group.children){
      if(child.localName==="g"){
        ctx.save();
        const m=(child as SVGGElement).transform.baseVal.consolidate()?.matrix;
        if(m)ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
        draw(child);
        ctx.restore();
      }else if(child.localName==="path"){
        const path=new Path2D(child.getAttribute("d")!);
        const fill=child.getAttribute("fill")!;
        const stroke=child.getAttribute("stroke")??outline;
        if(fill!=="none"){ctx.fillStyle=fill;ctx.fill(path);}
        if(stroke!=="none"){
          ctx.strokeStyle=stroke;
          ctx.lineWidth=Number(child.getAttribute("stroke-width")??width);
          ctx.stroke(path);
        }
      }else throw new Error("Texture anime chỉ nhận đường vẽ và nhóm");
    }
  }
  draw(root);
}
