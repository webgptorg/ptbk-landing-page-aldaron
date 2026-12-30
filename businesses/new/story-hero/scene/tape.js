import {T,group,box,basic} from './kit.js';

// Closed strip in the housing's coordinates. The shallow crown stiffens the
// blade across its width. The last centimetres rise into the exit slot.
export function blade(caseRoot){
  const strip=group(caseRoot,-44,0,0);
  strip.name='Tape blade';
  const hook=group(strip);
  hook.name='Tape hook';
  const navy='#26466C',steel=['#6B91B8','#426991','#C2D5ED'];
  box(hook,0,-6,0,2.4,14,18,steel,navy);
  box(hook,4,1.3,0,10,1.6,18,steel,false);
  for(const z of [-5,5])box(hook,5,2.3,z,2,1.1,2,navy,false);

  const n=32,profile=[[-9,-.4],[-7,.16],[0,.85],[7,.16],[9,-.4],[9,-1.7],[-9,-1.7]];
  const xyz=[],rgb=[],index=[];
  const palette=['#FFF5B4','#FFDA39','#FFDA39','#FFD438','#AF6518','#DD8823','#995814'];
  for(let i=0;i<n;i++)for(let j=0;j<profile.length;j++){
    const c=new T.Color(palette[j]),k=xyz.length/3;
    for(let d=0;d<4;d++){
      const [z,y]=profile[(j+Number(d>1))%profile.length];
      xyz.push((i+(d===1||d===2?1:0))/n,y,z);
      rgb.push(c.r,c.g,c.b);
    }
    index.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  const points=new T.Float32BufferAttribute(xyz,3);
  geo.setAttribute('position',points);
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(index);
  const body=new T.Mesh(geo,basic('#fff',{vertexColors:true}));
  body.frustumCulled=false;
  strip.add(body);
  const ticks=Array.from({length:39},(_,i)=>{
    const major=i%5===3,medium=i%5===0;
    const d=major?14:medium?9:6;
    const tick=box(strip,0,0,8.5-d/2,major?2.45:1.55,.48,d,major?'#AE4628':navy,false);
    tick.rotation.x=.1;
    return tick;
  });
  const lift=x=>3.2*Math.exp(x/17);
  return (ms,s,reach,scale=1)=>{
    // The casing moves 184 units, keeping the folded hook pinned to the
    // end face. New graduations emerge from the slot at a fixed pitch.
    const length=(21.28+184*s)*scale;
    hook.position.set(-length,lift(-length),0);
    for(let j=0;j<points.count;j++){
      const x=-length*xyz[j*3];
      points.setXY(j,x,xyz[j*3+1]+lift(x));
    }
    points.needsUpdate=true;
    ticks.forEach((tick,i)=>{
      const x=(12+5*i)*scale-length;
      tick.visible=x<-1;
      tick.position.x=x;
      tick.position.y=1.02-.1*tick.position.z+lift(Math.min(0,x));
    });
  };
}
