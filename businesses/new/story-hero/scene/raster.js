import {grainAt} from './grain.js';
// Orthographic software rasterizer for devices without WebGL2 and the floor pass.
// Every triangle is projected from the same Three scene. Depth is interpolated per
// sample so a moving tool can cross the silhouette of another mesh.
import {T} from './kit.js';
const texels = new WeakMap(), colors = new WeakMap(), attributes = new WeakMap();
function sampleMap(texture) {
  if(!texture?.image?.getContext)return null;
  let entry=texels.get(texture);
  if(!entry||entry.version!==texture.version){
    const img=texture.image,w=img.width,h=img.height;
    const pixels=img.getContext('2d').getImageData(0,0,w,h).data;
    entry={w,h,pixels:new Uint32Array(pixels.buffer),version:texture.version};
    texels.set(texture,entry);
  }
  return entry;
}
const rgb=c=>((c&255)<<16)|(c&65280)|(c>>16);
function inkOf(material) {
  let m=colors.get(material);
  const c=material.userData.pigment??material.color;
  if(!m||m.r!==c.r||m.g!==c.g||m.b!==c.b){
    m={r:c.r,g:c.g,b:c.b,col:rgb(c.getHex())};
    colors.set(material,m);
  }
  return m.col;
}
function meshColors(color) {
  if(!color)return null;
  let array=attributes.get(color);
  if(!array){
    array=new Uint32Array(color.count);
    const c=new T.Color();
    for(let i=0;i<array.length;i++)array[i]=rgb(c.fromBufferAttribute(color,i).getHex());
    attributes.set(color,array);
  }
  return array;
}
export function raster(canvas) {
  const ctx=canvas.getContext('2d',{alpha:true});
  const mvp=new T.Matrix4(),vp=new T.Matrix4(),post=new T.Matrix4();
  const opaque=[],blended=[];
  let width,height,depth,image,pixels,xyz=new Float32Array(4096);
  function size(w,h){
    if(w===width&&h===height)return;
    width=canvas.width=w;height=canvas.height=h;
    image=ctx.createImageData(w,h);
    pixels=new Uint32Array(image.data.buffer);
    depth=new Float32Array(w*h);
  }
  function draw(obj,reflection) {
    const geo=obj.geometry, position=geo.attributes.position;
    if(!position || !position.count)return;
    const array=position.array,uv=geo.attributes.uv?.array,ids=geo.index?.array;
    const matrix=obj.matrixWorld;
    mvp.multiplyMatrices(vp,matrix);
    const m=mvp.elements;
    if(xyz.length<array.length)xyz=new Float32Array(array.length*2);
    const p=xyz;
    let low=Infinity,high=-Infinity;
    for(let i=0;i<array.length;i+=3){
      const x=array[i],y=array[i+1],z=array[i+2];
      p[i]=m[0]*x+m[4]*y+m[8]*z+m[12];
      p[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
      p[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
      if(reflection){
        const e=matrix.elements,alt=e[1]*x+e[5]*y+e[9]*z+e[13];
        low=Math.min(low,alt);high=Math.max(high,alt);
      }
    }
    if(reflection&&low>55)return;
    const groups=Array.isArray(obj.material)?geo.groups:null;
    const vc=meshColors(geo.attributes.color);
    const opacityData=geo.attributes.color?.itemSize===4?geo.attributes.color.array:null;
    for(let g=0;g<(groups?.length??1);g++){
      const mat=groups?obj.material[groups[g].materialIndex]:obj.material;
      if(!mat||!mat.visible||mat.opacity<.003)continue;
      const mode=mat.side,prgb=inkOf(mat),tex=sampleMap(mat.map);
      const grain=!reflection&&!!mat.map?.userData.grain;
      const alpha=mat.opacity,write=mat.depthWrite;
      const start=groups?groups[g].start:geo.drawRange.start;
      const end=Math.min(ids?.length??position.count,start+(groups?groups[g].count:geo.drawRange.count));
      const sign=(reflection?-1:1)*(matrix.determinant()<0?-1:1);
      for(let j=start;j<end;j+=3){
        const a=ids?ids[j]:j, b=ids?ids[j+1]:j+1, c=ids?ids[j+2]:j+2;
        const i0=3*a,i1=3*b,i2=3*c;
        const x0=p[i0],y0=p[i0+1],z0=p[i0+2],
              x1=p[i1],y1=p[i1+1],z1=p[i1+2],
              x2=p[i2],y2=p[i2+1],z2=p[i2+2];
        const bx=x1-x0,by=y1-y0,cx=x2-x0,cy=y2-y0;
        const area=bx*cy-by*cx;
        if(Math.abs(area)<1e-6||(mode!==2&&(area*sign>0)!==(mode===1)))continue;
        const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),right=Math.min(width-1,Math.floor(Math.max(x0,x1,x2)-.5));
        const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),bottom=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)-.5));
        if(right<left||bottom<top)continue;
        const du=cy/area,dv=-by/area,eu=-cx/area,ev=bx/area;
        const dz1=z1-z0,dz2=z2-z0;
        const ca=vc?vc[a]:prgb,cb=vc?vc[b]:prgb,cc=vc?vc[c]:prgb;
        const shaded=ca!==cb||cb!==cc;
        const u0=(tex||grain)?uv[2*a]:0,v0=(tex||grain)?uv[2*a+1]:0;
        const u1=(tex||grain)?uv[2*b]-u0:0,v1=(tex||grain)?uv[2*b+1]-v0:0;
        const u2=(tex||grain)?uv[2*c]-u0:0,v2=(tex||grain)?uv[2*c+1]-v0:0;
        let h0=0,h1=0,h2=0;
        if(reflection){
          const f=matrix.elements;
          h0=array[i0]*f[1]+array[i0+1]*f[5]+array[i0+2]*f[9]+f[13];
          h1=array[i1]*f[1]+array[i1+1]*f[5]+array[i1+2]*f[9]+f[13]-h0;
          h2=array[i2]*f[1]+array[i2+1]*f[5]+array[i2+2]*f[9]+f[13]-h0;
        }
        // Intersect a scanline with each of the triangle's three half-spaces.
        // This keeps long diagonal edges cheap even with supersampling.
        const clipSpan=right-left>10;
        const invU=1/du,invW=1/dv,invT=1/(du+dv);
        for(let y=top;y<=bottom;y++){
          let u=du*(left+.5-x0)+eu*(y+.5-y0),w=dv*(left+.5-x0)+ev*(y+.5-y0);
          let begin=0,endX=right-left;
          if(clipSpan){
            if(du>0)begin=Math.max(begin,-u*invU);else if(du<0)endX=Math.min(endX,-u*invU);
            if(dv>0)begin=Math.max(begin,-w*invW);else if(dv<0)endX=Math.min(endX,-w*invW);
            if(du+dv<0)begin=Math.max(begin,(1-u-w)*invT);
            else if(du+dv>0)endX=Math.min(endX,(1-u-w)*invT);
            begin=Math.ceil(begin-.00001);endX=Math.floor(endX+.00001);
            if(begin>endX)continue;
            u+=du*begin;w+=dv*begin;
          }
          let k=y*width+left+begin;
          for(let x=begin;x<=endX;x++,k++,u+=du,w+=dv){
            if(u<-.00001||w<-.00001||u+w>1.00001)continue;
            const z=z0+dz1*u+dz2*w;
            if(z>depth[k])continue;
            let col=ca, opacity=alpha;
            if(opacityData)opacity*=(1-u-w)*opacityData[4*a+3]+u*opacityData[4*b+3]+w*opacityData[4*c+3];
            if(shaded){
              const t=1-u-w;
              col=((ca&255)*t+(cb&255)*u+(cc&255)*w+.5)|(((ca>>8&255)*t+(cb>>8&255)*u+(cc>>8&255)*w+.5)<<8)|(((ca>>16)*t+(cb>>16)*u+(cc>>16)*w+.5)<<16);
            }
            if(grain)col=grainAt(col,u0+u1*u+u2*w,v0+v1*u+v2*w,mat.map);
            if(tex){
              const iu=Math.min(tex.w-1,Math.max(0,((u0+u1*u+u2*w)*tex.w)|0));
              const iv=Math.min(tex.h-1,Math.max(0,((1-v0-v1*u-v2*w)*tex.h)|0));
              const rgba=tex.pixels[iu+tex.w*iv];
              col=rgba&16777215;opacity*=(rgba>>>24)/255;
              if(opacity<.004)continue;
            }
            if(reflection){
              const h=Math.max(0,h0+h1*u+h2*w);
              if(h>55)continue;
              opacity*=.18*(1-h/55)**2;
              depth[k]=z;pixels[k]=col|((opacity*255)<<24);continue;
            }
            if(write)depth[k]=z;
            if(opacity>.998){pixels[k]=col|0xff000000;continue;}
            const prev=pixels[k],other=(prev>>>24)/255*(1-opacity),total=opacity+other;
            const m=opacity/total,n=1-m;
            pixels[k]=((col&255)*m+(prev&255)*n)|(((col>>8&255)*m+(prev>>8&255)*n)<<8)|(((col>>16&255)*m+(prev>>16&255)*n)<<16)|((total*255)<<24);
          }
        }
      }
    }
  }
  function render(scene,camera,mirror=false){
    camera.updateMatrixWorld();scene.updateMatrixWorld(true);
    post.set(width/2,0,0,width/2,0,-height/2,0,height/2,0,0,1,0,0,0,0,1);
    vp.multiplyMatrices(post,camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    if(mirror)vp.scale(new T.Vector3(1,-1,1));
    depth.fill(Infinity);pixels.fill(0);opaque.length=blended.length=0;
    scene.traverseVisible(obj=>{
      if(!obj.isMesh||mirror&&(obj.userData.ignoreBounds||obj.userData.print))return;
      if(obj.material.transparent)blended.push(obj);else opaque.push(obj);
    });
    for(const obj of opaque)draw(obj,mirror);
    for(const obj of blended)draw(obj,mirror);
    ctx.putImageData(image,0,0);
  }
  return {size,render,dispose(){}};
}
