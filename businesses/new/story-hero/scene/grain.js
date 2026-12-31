import * as T from './vendor/three.module.min.js';

// Periodic gradient noise. Quintic interpolation keeps values and slopes
// continuous across lattice cells and across the edge of the material tile.
const gradients=new Float32Array(512);
let seed=7327;
for(let i=0;i<256;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const a=seed*(Math.PI*2/4294967296);
  gradients[2*i]=Math.cos(a);
  gradients[2*i+1]=Math.sin(a);
}
const fade=t=>t*t*t*(t*(t*6-15)+10);
function dot(x,y,u,v){
  let h=(Math.imul(x,0x457a2751)^Math.imul(y,0x2db9813b))>>>0;
  h=Math.imul(h^(h>>>16),0x6bb562a9);
  const i=((h^(h>>>16))&255)*2;
  return u*gradients[i]+v*gradients[i+1];
}
export function perlin(x,y,period=256){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  const a=(i%period+period)%period,b=(j%period+period)%period;
  const c=(a+1)%period,d=(b+1)%period;
  const t=fade(u),s=fade(v);
  return (1-s)*((1-t)*dot(a,b,u,v)+t*dot(c,b,u-1,v))
         +s*((1-t)*dot(a,d,u,v-1)+t*dot(c,d,u-1,v-1));
}

const N=512,base=202;
// The paper tile retains the original dry ink. Satin metal and glazed
// plastic borrow just a fraction of that variation. Glass and UI are flat.
const finishes=new Map();
const contrast={paper:1,steel:.22,enamel:.125,ceramic:.14,linen:.55,wood:.12};
function maple(u,v){
  // A low frequency warp bends successive growth rings together. Fibres
  // follow the long axis of the board, including its front and side faces.
  const wave=perlin(u*3,v*5)*.023+perlin(u*9,v*9,256)*.003;
  const z=v+wave;
  const rings=.5+.5*Math.cos(2*Math.PI*(z*19+perlin(u*4,z*13,256)*.42));
  return 8*perlin(u*5,z*22)+10*perlin(u*9,z*81)+5*perlin(u*17,z*173)
    -16*(rings**6-.2256);
}
function paintRow(kind,rgba,y){
  const source=kind==='paper'?null:finishes.get('paper').image.data;
  for(let x=0;x<N;x++){
    const u=(x+.5)/N,v=(y+.5)/N,k=(y*N+x)*4;
    const grain=p=>perlin(p*u,p*v,p);
    const n=source?(source[k]-base)*contrast[kind]+(kind==='wood'?maple(u,v):0)
                  :10*grain(5)+12*grain(17)+17*grain(47)
                    +21*grain(89)+26*grain(151)+32*grain(219);
    const gray=Math.max(150,Math.min(255,Math.round(base+n)));
    rgba[k]=rgba[k+1]=rgba[k+2]=gray;rgba[k+3]=255;
  }
}

// Only shared textures enter the queue, never a scene or its materials.
const queue=[],listeners=new Set();
const idle=typeof requestIdleCallback==='function';
let task=null;
function schedule(){
  if(task!==null||!listeners.size||!queue.length)return;
  task=idle?requestIdleCallback(work,{timeout:150}):setTimeout(work,8);
}
function work(deadline){
  task=null;
  const budget=deadline&&!deadline.didTimeout?Math.min(3,deadline.timeRemaining()):3;
  const end=performance.now()+budget;
  const job=queue[0];
  job.data??=new Uint8Array(N*N*4);
  do{
    paintRow(job.kind,job.data,job.y++);
  }while(job.y<N&&performance.now()<end);
  if(job.y===N){
    // Drop immutable GPU storage for the neutral tile before resizing it.
    job.texture.dispose();
    job.texture.image={data:job.data,width:N,height:N};
    job.texture.needsUpdate=true;
    queue.shift();
    if(!queue.length)requestAnimationFrame(()=>listeners.forEach(redraw=>redraw()));
  }
  schedule();
}
export function startGrain(onReady){
  const redraw=()=>onReady?.();
  const frame=requestAnimationFrame(()=>{
    listeners.add(redraw);
    if(queue.length)schedule();
    else redraw();
  });
  return ()=>{
    cancelAnimationFrame(frame);
    listeners.delete(redraw);
    if(!listeners.size&&task!==null){
      if(idle)cancelIdleCallback(task);else clearTimeout(task);
      task=null;
    }
  };
}
function finish(kind){
  if(finishes.has(kind))return finishes.get(kind);
  if(kind!=='paper')finish('paper');
  // The neutral texel cancels the colour multiplier from the first draw.
  // Keeping a map attached avoids recompiling shaders when grain arrives.
  const texture=new T.DataTexture(new Uint8Array([base,base,base,255]),1,1);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=4;
  texture.userData.grain=kind;
  texture.needsUpdate=true;
  finishes.set(kind,texture);
  queue.push({texture,kind,y:0});
  schedule();
  return texture;
}

// Sample the same map for the software renderer. Interpolate in linear light,
// applying the sRGB transfer to the gain once rather than per colour channel.
const gains=Float32Array.from({length:256},(_,i)=>(i/base)**(1/2.4));
export function grainAt(col,u,v,texture){
  if(texture.image.width===1)return col;
  const pixels=texture.image.data;
  const x=u*N-.5,y=v*N-.5,ix=Math.floor(x),iy=Math.floor(y),s=x-ix,t=y-iy;
  const a=ix&511,b=iy&511,c=(ix+1)&511,d=(iy+1)&511;
  const g=(1-t)*((1-s)*gains[pixels[((b<<9)+a)*4]]+s*gains[pixels[((b<<9)+c)*4]])
           +t*((1-s)*gains[pixels[((d<<9)+a)*4]]+s*gains[pixels[((d<<9)+c)*4]]);
  const bias=Math.max(-.99,14*(g-1)+.5);
  return Math.min(255,(col&255)*g+bias)|
        (Math.min(255,((col>>8)&255)*g+bias)<<8)|
        (Math.min(255,(col>>>16)*g+bias)<<16);
}

export function grainSurfaces(root,defaultFinish='paper'){
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.edge||mesh.userData.print)return;
    let node=mesh;
    while(node!==root&&!node.userData.finish)node=node.parent;
    const kind=node.userData.finish??defaultFinish;
    if(kind==='smooth')return;
    const g=mesh.geometry,m=mesh.material;
    if(!m.isMeshBasicMaterial||m.transparent||m.map||!g.attributes.normal)return;
    if(!g.boundingBox)g.computeBoundingBox();
    const d=g.boundingBox.getSize(new T.Vector3()).toArray().sort((a,b)=>a-b);
    if(d[1]<11||d[1]*d[2]<500)return;
    const position=g.attributes.position;
    const uv=new T.Float32BufferAttribute(new Float32Array(2*position.count),2);
    // Oblique projections in the mesh's own coordinates keep the pattern
    // continuous over neighbouring faces, including cylindrical housings.
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(kind==='wood')uv.setXY(i,x/244+.5,(z-.56*y)/210+.5);
      else if(kind==='steel')uv.setXY(i,(x+.12*y-.46*z)/360+.28,(y-.85*z)/109+.37);
      else uv.setXY(i,(.82*x+.1*y-.72*z)/238+.23,(-.43*x+.92*y-.55*z)/238+.64);
    }
    g.setAttribute('uv',uv);
    m.userData.pigment=m.color.clone();
    m.color.multiplyScalar(255/base);
    m.map=finish(kind);
  });
}
