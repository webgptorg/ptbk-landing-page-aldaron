import {printFont} from './lettering.js';
import {gripFrame,inset} from './hands.js';
import {keypadSteps} from './invoice.js';
import {T,v,group,roundBox,cyl,decal,ease,arc,rod} from './kit.js';
import {point,faceRotation} from './space.js';

const navy='#17386C',blue='#294F83',ice='#D6E6FA',gold='#FFAA3A';
function lettering(parent,x,y,z,w,h,text,size,color=navy,italic=false){
  return decal(parent,x,y,z,w,h,(ctx,W,H)=>{
    ctx.fillStyle=color;
    ctx.font=printFont(size,italic);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,W/2,H*.49,W-1);
  });
}

// Grip and contact are sockets in a single, moving local coordinate frame.
// Solving both hands from there keeps the fingertips on the same spots
// during the small lift of the paper and the recoil of a pressed key.
export function pairedTool(id,locale='cs'){
  const root=group(),writing=id==='02';
  root.name=writing?'Call notes':'Invoice keypad';
  const action=writing?notes(root,locale):calculator(root,locale);
  const tilt=new T.Quaternion();
  const hold=gripFrame(v(0,-1,0),v(0,0,1));
  const touch=gripFrame(v(.45,-.26,1),v(0,1,0));
  function paired(ms,robot,join=1){
    root.scale.setScalar(Math.max(.001,join));
    const lift=ease(ms,0,410)-.65*(writing?ease(ms,1930,2400):ease(ms,2790,3260));
    const drift=Math.sin(ms*.006)*lift;
    root.position.copy(point((writing?222:241)-13*lift,235-24*lift+2*drift,119+9*lift));
    root.quaternion.copy(faceRotation).multiply(tilt.setFromEuler(
      new T.Euler(-.32+.045*drift,.31+.065*lift,.15-.055*lift,'YXZ')));
    const {palm,press,axis}=action(ms);
    const edge=root.localToWorld(writing?v(-20,-53,-2.5):v(-9,-57,0));
    robot.grip(edge,root.quaternion.clone().multiply(hold),writing?5.3:6.5,lift,.3*press);
    if(join<1){
      // Keep the bottom of the pad attached to the closing jaw.
      const offset=robot.hand.localToWorld(v(-inset,0,0)).sub(edge);
      root.position.add(offset);
    }
    // The jaws close around the pencil perpendicular to its shaft.
    // On the calculator the long finger touches just one key at a time.
    const facing=writing?gripFrame(v(1,0,0).addScaledVector(axis,-axis.x),v().crossVectors(axis,v(1,0,0))):touch;
    robot.grip(root.localToWorld(palm),root.quaternion.clone().multiply(facing),
      writing?5.1:0,.7+.3*lift,press,true,0,0,!writing);
  }
  return {root,paired};
}

function notes(root,locale){
  roundBox(root,0,0,-4,90,116,7,6,[blue,navy,ice],navy);
  const paper=roundBox(root,0,0,.7,85,110,4,4,['#FFFEF8','#BDCEE5','#FFF5DA'],false);
  paper.userData.finish='paper';
  for(let i=-2;i<=2;i++){
    const loop=new T.Mesh(new T.TorusGeometry(5,1.65,7,24),new T.MeshBasicMaterial({color:blue}));
    loop.rotation.y=Math.PI/2;loop.position.set(i*15,53,-.7);root.add(loop);
  }
  lettering(root,0,33,3,68,17,locale==='en'?'CALL':'HOVOR',12.5,'#50709B');
  for(const y of [20,-5,-26,-42])rod(root,[-33,y,2.85],[33,y,2.85],.74,'#BECEE6');
  const writing=lettering(root,0,6,3.2,68,21,locale==='en'?'Thursday':'Čtvrtek',19,navy,true);
  const {position,uv}=writing.geometry.attributes;
  const line=group(root,-31,-12,3);
  rod(line,[0,0,0],[61,2,0],1.6,'#EE9634');
  const pencil=group(root);
  // Pencil origin is the graphite tip. Grip lies partway along its axis.
  const part=(from,to,r1,r2,c)=>cyl(pencil,0,(from+to)/2,0,r2,r1,to-from,c,false,12);
  part(0,5,.55,2.25,navy);part(5,15,2.25,5.1,'#FDD997');
  part(15,68,5.1,5.1,gold);part(68,74,5.2,5.2,navy);
  part(74,82,5,5,'#FA8262');
  rod(pencil,[-3,16,4],[-3,66,4],.9,'#FFDC75');
  return ms=>{
    const write=ease(ms,450,1480),underline=ease(ms,1690,1950);
    const load=ease(ms,0,450),move=ease(ms,1480,1690),exit=ease(ms,1950,2395);
    for(const i of [1,3]){
      position.setX(i,68*write-34);
      uv.setX(i,write);
    }
    position.needsUpdate=uv.needsUpdate=true;
    writing.visible=write>.001;line.visible=underline>.001;
    line.scale.x=Math.max(.001,underline);
    const pressure=arc(ms,370,1570)+arc(ms,1650,2020);
    const scrawl=Math.sin(15*Math.PI*write)*Math.sin(Math.PI*write);
    const x=-34+68*write+42*(1-load)-65*move+61*underline-7*exit;
    const y=5+5*scrawl-17*move+2*underline-31*exit-20*(1-load);
    pencil.position.set(x,y,3.4+19*(1-load)+10*arc(ms,1480,1690)+16*exit);
    const axis=v(.48+.055*scrawl,.74+.1*load+.3*exit,.56).normalize();
    pencil.quaternion.setFromUnitVectors(v(0,1,0),axis);
    return {palm:pencil.position.clone().addScaledVector(axis,41),press:pressure,axis};
  };
}

function calculator(root,locale){
  roundBox(root,0,0,0,88,122,13,9,['#4670A9',navy,'#90B6E9'],navy);
  roundBox(root,0,38,7,74,28,2.6,4,'#C9F0E7',false);
  const steps=keypadSteps();
  const screens=[{value:'0'},...steps].map(({value,pending})=>
    lettering(root,pending?4:0,38,8.6,pending?54:66,23,locale==='en'?value.replace(/\s/g,','):value,20,'#103D46'));
  const plus=lettering(root,-28,38,8.7,12,16,'+',14,'#103D46');
  const keys=new Map();
  for(const [row,symbols] of ['789÷','456×','123−','0.=+'].entries()){
    [...symbols].forEach((symbol,col)=>{
      const x=-28.5+19*col,y=11-18*row;
      const key=group(root,x,y,8),op=col===3||symbol==='=';
      const face=roundBox(key,0,0,0,15.5,14.4,5,2.5,op?gold:'#F1F7FF',false);
      lettering(key,0,0,2.75,14,14,symbol,12.4);
      keys.set(symbol,{x,y,key,face,op});
    });
  }
  const sequence=steps.map(({key,time})=>({...keys.get(key),time}));
  return ms=>{
    let x=41,y=-41,count=0,press=0;
    for(const {key,face,op} of keys.values()){
      key.position.z=8;face.material.color.set(op?gold:'#F1F7FF');
    }
    for(const step of sequence){
      const t=ease(ms,step.time-155,step.time-60);
      x+=(step.x-x)*t;y+=(step.y-y)*t;
      if(ms>=step.time-5)count++;
      const amount=arc(ms,step.time-83,step.time+83);
      if(amount>0){
        press=amount;step.key.position.z=8-2.2*amount;
        step.face.material.color.lerp(new T.Color('#FFB543'),amount);
      }
    }
    screens.forEach((screen,i)=>screen.visible=i===count);
    plus.visible=!!steps[count-1]?.pending;
    const retreat=ease(ms,2800,3260);
    const palm=v(x+30*retreat,y+23*retreat,22-13.6*press+7*retreat);
    return {palm,press};
  };
}
