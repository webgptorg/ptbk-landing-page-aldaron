import {T,v,group,rod,basic,connect,arc,ease} from './kit.js';
import {right,up,near,faceRotation} from './space.js';
const warm='#F39131';
function tint(obj,alpha){
  obj.visible=alpha>.001;
  obj.traverse(o=>{
    if(o.material){o.material.transparent=true;o.material.depthWrite=false;o.material.opacity=alpha*(o.userData.alpha??1);}
  });
}
function ring(g,r,t,color,a=0,len=Math.PI*2){
  const mesh=new T.Mesh(new T.TorusGeometry(r,t,8,42,len),basic(color));
  mesh.rotation.z=a;g.add(mesh);return mesh;
}
// Bind the burst once to the upper rim of a real triangle. Keep that point
// in the chosen mesh's local space so it follows rising paper and hinges.
function rimPoint(prop,x) {
  prop.updateWorldMatrix(true,true);
  const a=v(),b=v(),point=v();
  let part,top=-Infinity;
  prop.traverseVisible(mesh=>{
    if(!mesh.isMesh||mesh.userData.ignoreBounds||mesh.userData.edge||mesh.userData.print)return;
    const {index,attributes:{position}}=mesh.geometry;
    const count=index?.count??position.count;
    for(let i=0;i<count;i++){
      const j=i%3===2?i-2:i+1;
      a.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(mesh.matrixWorld);
      const u=a.dot(right),w=b.dot(right);
      if(x<Math.min(u,w)||x>Math.max(u,w)||u===w)continue;
      a.lerp(b,(x-u)/(w-u));
      const y=a.dot(up);
      if(y>top){top=y;part=mesh;point.copy(a);}
    }
  });
  if(!part)return ()=>prop.getWorldPosition(point);
  part.worldToLocal(point);
  const world=v();
  return ()=>part.localToWorld(world.copy(point));
}
export function emphasis(root,prop,id,left,width) {
  const x=left+width*({
    '01':.32,'03':.23,'05':.25,'07':.25,'08':.252,'10':.18,'11':.377,
    '13':.372,'15':.387,'16':.193,'17':.282
  }[id]??.225);
  const origin=prop.userData.emphasis??rimPoint(prop,x);
  const rays=group(root),strokes=[];
  const darken=['08','13','15','17'].includes(id);
  const apricot=new T.Color(warm),amber=new T.Color('#C96113'),paint=basic(warm);
  rays.scale.setScalar(id==='13'?1:.90);
  // A fan of rods leaves a small clear gap above the rim. Swivel the fan
  // around world Y on orbit, so the separate strokes never line up edge-on.
  const directions=id==='16'
    ? [[-.56,.83,.08,18,19],[0,1,.08,18,24],[.56,.83,.08,18,19]]
    : [[-.83,.56,.18,19,19],[-.36,.93,-.16,19,24],[.28,.96,.09,20,17]];
  for(const [dx,dy,dz,start,len] of directions){
    const dir=v(dx,dy,dz).applyQuaternion(faceRotation).normalize();
    const stroke=group(rays);
    stroke.position.copy(dir).multiplyScalar(start);
    stroke.quaternion.setFromUnitVectors(v(0,1,0),dir);
    const dash=new T.Mesh(new T.CapsuleGeometry(2.08,len,4,10),paint);
    dash.position.y=len/2;
    stroke.add(dash);
    strokes.push(stroke);
  }
  function move(t,yaw=0) {
    rays.position.copy(root.worldToLocal(origin()));
    const angle=yaw*Math.PI/180;
    rays.rotation.y=angle-.34*Math.sin(angle);
    // Keep warm strokes legible where they project over wood or packaging.
    if(darken)paint.color.lerpColors(apricot,amber,.5-.5*Math.cos(angle));
    strokes.forEach((s,i)=>s.scale.setScalar(1+.22*arc(t,60*i,480+60*i)));
  }
  move(999);
  return {rays,move};
}


export function effects(parent,id,prop){
  const fx=group(parent);
  const local=(u)=>prop.root.localToWorld(prop.target(u));
  let update=()=>{};
  if(id==='13'){
    const fanGeo=new T.BufferGeometry(),corners=new T.Float32BufferAttribute(new Float32Array(9),3);
    fanGeo.setAttribute('position',corners);
    const fan=new T.Mesh(fanGeo,basic('#FF6A20',{side:T.DoubleSide}));
    fan.userData.alpha=.26;fan.frustumCulled=false;fx.add(fan);
    const streak=rod(fx,[0,0,0],[0,1,0],.85,'#FFF4CC');
    const line=rod(fx,[0,0,0],[0,1,0],2.15,'#F7551D');
    const core=rod(fx,[0,0,0],[0,1,0],.72,'#FFF6C2');
    update=(ms,s,tip)=>{
      tint(fx,ease(ms,900,995)-ease(ms,1570,1670));if(!fx.visible)return;
      const [a,b]=prop.barcode(s).map(q=>prop.root.localToWorld(q));
      [tip,a,b].forEach((p,i)=>corners.setXYZ(i,p.x,p.y,p.z));
      corners.needsUpdate=true;
      connect(streak,tip,a.clone().lerp(b,.5));connect(line,a,b);
      const n=prop.normal().multiplyScalar(1.9);connect(core,a.clone().add(n),b.clone().add(n));
    };
  }
  if(['12','15'].includes(id)){
    const o=ring(fx,1,.09,'#F59232');fx.quaternion.copy(faceRotation);
    update=(ms,s)=>{
      const t=ease(ms,894,1330);
      tint(fx,t>0?1-t:0);o.scale.setScalar(5+t*23);
      fx.position.copy(local(s)).addScaledVector(near,9);
    };
  }
  if(id==='02'){
    // Bend each rounded stroke into an arc once. Even at partial opacity,
    // a single continuous mesh leaves no dark joints at the two ends.
    const waves=Array.from({length:3},()=>{
      const geom=new T.CapsuleGeometry(1.95,32,5,10,12);
      const points=geom.getAttribute('position');
      for(let j=0;j<points.count;j++){
        const a=points.getY(j)/24,r=24+points.getX(j);
        points.setXY(j,r*Math.cos(a),r*Math.sin(a));
      }
      const wave=new T.Mesh(geom,basic('#F68B24'));
      fx.add(wave);
      return wave;
    });
    update=(ms,s)=>{
      fx.position.copy(local(s));
      prop.body.getWorldQuaternion(fx.quaternion);
      const live=ease(ms,175,355)-ease(ms,2050,2260);
      fx.visible=live>.001;
      if(!fx.visible)return;
      waves.forEach((wave,i)=>{
        const t=(ms/750+i/3)%1;
        wave.position.x=-6+14*t;
        wave.scale.setScalar((14+28*t)/24);
        tint(wave,live*ease(t,0,.2)*(1-ease(t,.53,1)));
      });
    };
  }

  return {fx,update};
}
