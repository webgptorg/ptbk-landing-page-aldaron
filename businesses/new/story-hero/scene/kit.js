// Orthographic illustration kit. Geometry is modelled in world units, Y up.
// Face colours are authored in sRGB. No lighting / tone mapping changes the brand palette.
import * as T from './vendor/three.module.min.js';
export {T};
export const ink = '#29476C';
export const sat = x => Math.max(0, Math.min(1, x));
export function ease(t, a, b) { const u=sat((t-a)/(b-a)); return u*u*(3-2*u); }
export function arc(t, a, b) { return Math.sin(sat((t-a)/(b-a))*Math.PI)**2; }
export const v = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function group(parent,x=0,y=0,z=0) {
  const g=new T.Group(); g.position.set(x,y,z); parent?.add(g); return g;
}
export function basic(c,params={}) {
  return new T.MeshBasicMaterial({color:c,...params});
}
// Round, constant-section edge piping, combined into a single mesh per solid.
// Actual geometry, including the edges, participates in the depth test.
function piping(geometry,thickness) {
  const lines=new T.EdgesGeometry(geometry,30);
  const a=lines.attributes.position;
  const xyz=[], indices=[], n=7;
  const p=v(),q=v(),d=v(),t=v(),b=v(),s=v();
  for(let i=0;i<a.count;i+=2){
    p.fromBufferAttribute(a,i); q.fromBufferAttribute(a,i+1);
    d.subVectors(q,p).normalize();
    if(d.lengthSq()<.5) continue;
    t.set(0,1,0); if(Math.abs(d.y)>.9)t.set(1,0,0);
    t.cross(d).normalize();b.crossVectors(d,t);
    p.addScaledVector(d,-thickness*.46); q.addScaledVector(d,thickness*.46);
    const start=xyz.length/3;
    for(let j=0;j<n;j++){
      const angle=Math.PI*2*j/n;
      s.copy(t).multiplyScalar(Math.cos(angle)*thickness).addScaledVector(b,Math.sin(angle)*thickness);
      xyz.push(p.x+s.x,p.y+s.y,p.z+s.z,q.x+s.x,q.y+s.y,q.z+s.z);
      const u=start+j*2,w=start+((j+1)%n)*2;
      indices.push(u,w,w+1,u,w+1,u+1);
    }
  }
  lines.dispose();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3)); g.setIndex(indices); return g;
}
function solid(parent,g,x,y,z,color,outline) {
  let m;
  if (Array.isArray(color)) {
    const [front,side,top]=color.map(c=>new T.Color(c)), n=g.attributes.normal;
    const colors=new Float32Array(3*n.count);
    for(let i=0;i<n.count;i++){
      const c=n.getY(i)>.62?top:n.getZ(i)>.7?front:side;
      c.toArray(colors,3*i);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    m=basic('#ffffff',{vertexColors:true});
  } else m=color?.isMaterial ? color : basic(color);
  const mesh=new T.Mesh(g,m);
  mesh.position.set(x,y,z);
  if(outline){
    // Structural edges use a washed ink. Small pieces get a finer line
    // and borrow more of their own face colour instead of a second navy rim.
    if(!g.boundingBox)g.computeBoundingBox();
    const d=g.boundingBox.getSize(v()),span=Math.max(d.x,d.y,d.z);
    const fine=span<50;
    const c=new T.Color(outline);
    const albedo=Array.isArray(color)?new T.Color(color[0]):m.color;
    c.lerp(albedo,fine?.14:.067);
    const edge=new T.Mesh(piping(g,fine?.435:.535),basic(c,{side:T.DoubleSide}));
    edge.userData.edge=true;
    mesh.add(edge);
  }
  parent?.add(mesh);return mesh;
}
export function box(parent,x,y,z,w,h,d,c,outline=ink){
  return solid(parent,new T.BoxGeometry(w,h,d),x,y,z,c,outline);
}
function extrusion(shape,d) {
  const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:5});
  geo.translate(0,0,-d/2);return geo;
}
export function roundBox(parent,x,y,z,w,h,d,r,c,outline=ink){
  if(r<=0)return box(parent,x,y,z,w,h,d,c,outline);
  const a=w/2,b=h/2;
  r=Math.min(a,b,r);
  const s=new T.Shape();
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-Math.PI/2,0,false);
  s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,Math.PI/2,false);
  s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI,false);
  s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5,false);
  s.closePath();
  return solid(parent,extrusion(s,d),x,y,z,c,outline);
}
export function poly(parent,points,z,d,c,outline=ink) {
  const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  s.closePath();return solid(parent,extrusion(s,d),0,0,z,c,outline);
}
export function cyl(parent,x,y,z,rt,rb,h,c,outline=ink,n=32) {
  return solid(parent,new T.CylinderGeometry(rt,rb,h,n),x,y,z,c,outline);
}
export function ball(parent,x,y,z,r,c) {
  return solid(parent,new T.SphereGeometry(r,20,12),x,y,z,c,false);
}
export function connect(mesh,a,b,axis='y') {
  const d=v().subVectors(b,a);
  mesh.position.lerpVectors(a,b,.5);
  mesh.scale[axis]=Math.max(.0001,d.length());
  mesh.quaternion.setFromUnitVectors(axis==='y'?v(0,1,0):v(1,0,0),d.normalize());
  return mesh;
}
export function rod(parent,a,b,r,c) {
  const p=Array.isArray(a)?v(...a):a,q=Array.isArray(b)?v(...b):b;
  return connect(cyl(parent,0,0,0,r,r,1,c,false,12),p,q);
}
// Ink printed on a physical surface; depth testing and filtering stay active.
export function decal(parent,x,y,z,w,h,paint) {
  const canvas=document.createElement('canvas'), k=4;
  canvas.width=Math.ceil(k*w);canvas.height=Math.ceil(k*h);
  const ctx=canvas.getContext('2d');ctx.scale(canvas.width/w,canvas.height/h);
  ctx.lineJoin='round';ctx.lineCap='round';
  paint(ctx,w,h);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  const mesh=solid(parent,new T.PlaneGeometry(w,h),x,y,z,basic('white',{map:tex,transparent:true,depthWrite:false,alphaTest:.008}),false);
  mesh.userData.print=true;return mesh;
}
export function release(root){
  root.traverse(node=>{
    node.geometry?.dispose();
    if(node.material) for(const m of [node.material].flat()){if(!m.map?.userData.grain)m.map?.dispose();m.dispose();}
  });
  root.removeFromParent();
}
