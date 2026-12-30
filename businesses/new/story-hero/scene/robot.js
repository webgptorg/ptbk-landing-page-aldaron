import {gripper,inset} from './hands.js';
import {grainSurfaces} from './grain.js';
import {T,v,group,box,roundBox,ease,arc} from './kit.js';
import {right,up,near,faceRotation,point} from './space.js';
const blue='#17386C';
const easeClamp=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
const yAxis=v(0,1,0);
// Distinguish the back and the two side panels when the camera orbits.
// Flat face colours define the corners without any wireframe geometry.
function casing(parent,x,y,z,w,h,d,palette){
  const mesh=box(parent,x,y,z,w,h,d,palette,false);
  const {color,normal}=mesh.geometry.attributes;
  const rear=palette[1]===blue?new T.Color('#31558A'):new T.Color('#85A5D1');
  const underside=new T.Color(palette[1]).multiplyScalar(.78);
  for(let i=0;i<normal.count;i++){
    if(normal.getZ(i)<-.9)rear.toArray(color.array,i*3);
    if(normal.getY(i)<-.9)underside.toArray(color.array,i*3);
  }
  return mesh;
}
// One closed solid. The top and the left wall each lose a triangle.
// Their two cut faces meet along a sloping valley from the centre of
// the lid to the mouth on the -X side. The display is on the +Z side.
function headShell(parent,w){
  const h=w/2;
  const a=[-h,0,h],b=[-h,0,-h],c=[h,0,-h],d=[h,0,h];
  const A=[-h,w,h],B=[-h,w,-h],C=[h,w,-h],D=[h,w,h];
  const centre=[0,w,0],mouth=[-h,h,0];
  const xyz=[],rgb=[];
  function panel(tone,p,q,r,s){
    const color=new T.Color(tone);
    // Duplicate corner attributes for hard normals and separate inks.
    for(const point of s?[p,q,r,p,r,s]:[p,q,r]){
      xyz.push(...point);
      rgb.push(color.r,color.g,color.b);
    }
  }
  panel('#FFFFFF',a,d,D,A);
  panel(blue,d,c,C,D);
  panel('#31558A',c,b,B,C);
  panel(new T.Color(blue).multiplyScalar(.78),a,b,c,d);
  panel(blue,b,a,mouth);
  panel(blue,b,mouth,B);
  panel(blue,a,A,mouth);
  const frost='#DEEAFC';
  panel(frost,A,D,centre);
  panel(frost,D,C,centre);
  panel(frost,C,B,centre);
  panel('#102B55',A,centre,mouth);
  panel('#1D437A',centre,B,mouth);
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  shell.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  shell.computeVertexNormals();
  const mesh=new T.Mesh(shell,new T.MeshBasicMaterial({vertexColors:true}));
  mesh.name='Head shell';
  parent.add(mesh);
  return mesh;
}

// Rigid pieces follow named joints, with the bendable sleeves swept through
// the solved points. Locomotion moves the root, leaving task poses local.
export function robot(parent) {
  const base=group(parent),bones={};
  base.name='Promptbook';
  function joint(parent,name,x=0,y=0,z=0){
    const bone=new T.Bone();
    bone.name=name; bone.position.set(x,y,z);
    parent.add(bone); bones[name]=bone;
    return bone;
  }
  const pelvis=joint(base,'Pelvis',0,42.5);
  const legs=[-1,1].map(side=>{
    const suffix=side<0?'L':'R';
    const hip=joint(pelvis,'Hip.'+suffix,27*side,0,-27*side);
    const knee=joint(hip,'Knee.'+suffix,0,-11);
    const ankle=joint(knee,'Ankle.'+suffix,0,-10.25);
    casing(ankle,0,0,0,42.5,42.5,42.5,['#CFDFF6',blue,'#EFF4FD']);
    return {hip,knee,ankle,side};
  });
  const chest=joint(pelvis,'Chest',0,42.25);
  casing(chest,0,0,0,96.6,84.5,96.6,['#E0EBFB','#9EB5D9','#EDF3FF']);
  const neck=joint(chest,'Neck',0,49.5);
  // A short, almost square socket overlaps both panels even at full tilt.
  const collar=group(neck);
  const post=roundBox(collar,0,0,0,30,30,20,3.8,['#31578C',blue,'#5279A9'],false);
  post.rotation.x=Math.PI/2;
  const head=joint(neck,'Head',0,7);
  const w=156.4,h=w/2;
  headShell(head,w);
  roundBox(head,0,h,h+.3,w*.68,w*.54,1.1,w*.095,'#111318',false);
  const face=group(head,0,h,h+1.05);
  const eyes=group(face,0,.073*w,0);
  for(const s of [-1,1])box(eyes,s*.126*w,0,0,.0422*w,.0842*w,.35,'#FFFFFF',false);
  for(const [x,y,width] of [[.353,.553,1],[.395,.595,1],[.437,.637,3],[.563,.595,1],[.605,.553,1]]){
    box(face,(x+.021*width-.5)*w,(.5-y-.021)*w,0,.0422*w*width,.0422*w,.36,'#FFFFFF',false);
  }
  const down=v(0,-1,0);
  function chain(side,x,y,z){
    const shoulder=joint(chest,'Shoulder.'+side,x,y,z);
    const elbow=joint(shoulder,'Elbow.'+side,0,-38);
    const wrist=joint(elbow,'Wrist.'+side,0,-48);
    const palm=gripper(wrist),sweep=arm(base);
    const origin=v(),bend=v(),axis=v(),worldQ=new T.Quaternion();
    function solve(p,lift,progress,pressure,secondary,phase){
      origin.copy(shoulder.position).add(chest.position).add(pelvis.position);
      const flex=Math.sin(Math.PI*progress);
      bend.lerpVectors(origin,p,secondary?.40:.475);
      if(secondary){
        bend.addScaledVector(right,20+10*flex+8*phase);
        bend.addScaledVector(up,-21-13*progress-6*phase);
        bend.addScaledVector(near,13+17*progress);
        // Wrap around the torso first, then reach across to the keypad.
        const across=easeClamp(340-(400+p.dot(right)),0,40);
        bend.lerp(v(91+6*phase,97+4*phase,79+8*progress),across);
        bend.z=Math.max(bend.z,8+54*progress);
      }else{
        bend.addScaledVector(up,-38-10*progress-26*lift+7*phase);
        bend.addScaledVector(near,Math.min(11,7+.07*p.dot(near)));
        bend.addScaledVector(right,-22*lift-8*flex);
        const clearance=easeClamp(bend.y,109,134);
        bend.addScaledVector(near,-Math.sqrt(3)*clearance*Math.max(0,bend.y-111));
        bend.addScaledVector(right,-12*clearance);
        // Keep the outside of the fillet clear of the lower left corner
        // as the gripping wrist folds back towards the chest.
        bend.addScaledVector(right,-18*ease(p.y,105,154));
      }
      // Leave room for the lower front corner when the head looks down.
      const drop=13*easeClamp(pitch,.01,.095);
      if(secondary)bend.z+=drop+3;
      bend.y=Math.max(16,bend.y-drop);
      // The limbs telescope along the local -Y axis. Cancel the accumulated
      // chain rotation at the wrist so the grip can be posed independently.
      axis.subVectors(bend,origin);
      elbow.position.y=-axis.length();
      shoulder.quaternion.setFromUnitVectors(down,axis.normalize());
      axis.subVectors(p,bend);
      wrist.position.y=-axis.length();
      worldQ.setFromUnitVectors(down,axis.normalize());
      elbow.quaternion.copy(shoulder.quaternion).invert().multiply(worldQ);
      wrist.quaternion.copy(worldQ).invert();
      const squeeze=1+.043*flex+.024*progress+.017*phase;
      palm.scale.set(squeeze+.032*pressure,squeeze-.073*pressure,squeeze-.036*pressure);
      palm.pinch(2.7+.55*phase,.38-.18*progress,pressure);
      palm.quaternion.copy(palm.userData.rest);
      sweep(origin,bend,p,phase,secondary);
    }
    return {palm,solve};
  }
  // A swept section can extend 11.3 units from its centre. Bury the
  // whole end cap inside the 96.6-wide torso in every arm orientation.
  const primary=chain('L',-33.5,23.25,19),secondary=chain('R',33.5,25.25,4);
  base.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(Object.values(bones));
  let wave=0,follow=0,pitch=0,join=1;
  const landing=[point(288,260,93),v(68,88,51)];
  const resting=[primary.palm.userData.rest,faceRotation.clone().multiply(
    new T.Quaternion().setFromEuler(new T.Euler(.44,-.26,.53,'YXZ')))];
  function reach(p,lift,progress,pressure=0){
    primary.solve(p,lift,progress,pressure,false,wave);
  }
  function support(p,progress,pressure=0){
    secondary.solve(p,0,progress,pressure,true,follow);
  }
  // The target is a point on the tool, never the centre of a solid hand.
  // Compute wrist translation *after* orienting the gripper at that point.
  function grip(target,orientation,radius,progress,pressure=0,other=false,open=0,lift=0,tap=false){
    const chain=other?secondary:primary;
    const key=Number(tap);
    const wrist=target.clone().add(v(inset+(26.6-inset)*key,-2.8*key,0).applyQuaternion(orientation));
    // Match the touchdown exactly, even for two-handed jobs. Interpolate
    // the end effector before IK so the entire sleeve follows the wrist.
    const index=other?1:0;
    wrist.lerp(landing[index],1-join);
    if(other)wrist.y-=13*Math.sin(Math.PI*join);
    progress*=join; pressure*=join;
    chain.solve(wrist,lift*join,progress,pressure,other,other?follow:wave);
    const hand=chain.palm;
    hand.quaternion.copy(resting[index]).slerp(orientation,join);
    // Keep length and contact surfaces invariant while the cuff flexes.
    hand.scale.set(1,1,1+.03*progress-.042*pressure);
    hand.pinch(2.7+(radius-2.7)*join,.38+(open-.38)*join,pressure,key*join);
  }
  function stance(ms,progress,idle=0,tilt=0,engagement=1){
    join=engagement;
    pitch=tilt;
    base.position.set(0,0,0);base.quaternion.identity();
    for(const {hip,knee,ankle} of legs){
      knee.position.set(0,-11,0);ankle.position.set(0,-10.25,0);
      hip.quaternion.identity();knee.quaternion.identity();ankle.quaternion.identity();
    }
    wave=.36*idle+.82*Math.sin(ms*.006)*Math.sin(Math.PI*ms/2400);
    follow=.48*idle+Math.sin((ms-220)*.005)*Math.sin(Math.PI*ms/2400);
    chest.position.set(-1.5*progress,42.25-.8*progress+.48*idle,1.35*progress);
    // Opposed timing keeps the free hand active during all single-tool jobs.
    const counter=ease(ms,340,1040)-ease(ms,1720,2395);
    support(v(68+10*follow-17*counter,88+21*counter+6*follow,51+32*counter+6*idle),counter,.4*wave);
    secondary.palm.quaternion.copy(faceRotation).multiply(new T.Quaternion().setFromEuler(
      new T.Euler(.44+.18*follow,-.26-.17*counter,.53+.14*follow-.35*counter,'YXZ')));
  }
  function gaze(yaw,tilt,blink,eyeX=0,eyeY=0){
    const extension=Math.max(0,68.4*Math.tan(Math.abs(tilt))-10)+6*ease(Math.abs(yaw),.34,.72);
    head.position.y=7+extension;
    collar.position.y=extension*.5;
    collar.scale.y=1+extension/20;
    collar.rotation.y=yaw;
    head.quaternion.setFromAxisAngle(right,tilt).multiply(new T.Quaternion().setFromAxisAngle(yAxis,yaw));
    eyes.position.set(.079*w*eyeX,(.073-.049*eyeY)*w,0);
    eyes.scale.y=blink;
  }
  function jump(ms,distance){
    stance(0,0);
    // A ballistic flight with a short, damped follow-through. The feet
    // settle first, followed by the chest, then the head and the wrists.
    const t=easeClamp(ms,68,754),flight=4*t*(1-t);
    const travel=(1-t)*(1-t*t*.87);
    const sink=arc(ms,716,923),recover=arc(ms,876,1030);
    const swing=Math.sin(t*Math.PI)*Math.cos(t*Math.PI);
    base.position.copy(right).multiplyScalar(distance*travel);
    base.position.y=81*flight;
    base.quaternion.setFromAxisAngle(near,.064*flight-.026*sink);
    chest.position.y+=3*flight-8.3*sink+1.35*recover;
    for(const {side,hip,knee,ankle} of legs){
      hip.quaternion.setFromAxisAngle(near,side*.7*flight+.42*swing);
      knee.quaternion.setFromAxisAngle(right,-(.43+.12*side)*flight);
      ankle.quaternion.setFromAxisAngle(near,-side*.4*flight+.17*swing);
    }
    const lag=arc(ms,148,860),land=arc(ms,757,972);
    wave=lag;follow=-lag;
    gaze(.195-.18*flight,-.036-.035*swing+.078*land,1-.48*arc(ms,760,885),-.4*flight,.3*flight);
    const lead=landing[0].clone().addScaledVector(right,-14*flight)
      .addScaledVector(up,29*lag-8*land).addScaledVector(near,14*flight);
    reach(lead,0,lag,land);
    support(landing[1].clone().add(v(22*flight,26*lag-9*land,-22*flight)),lag,land);
    secondary.palm.quaternion.copy(faceRotation).multiply(new T.Quaternion().setFromEuler(
      new T.Euler(.44,-.26,.53+.42*flight,'YXZ')));
  }
  grainSurfaces(base,'ceramic');
  return {base,bones,skeleton,head,reach,support,grip,stance,jump,gaze,hand:primary.palm,otherHand:secondary.palm};
}
// Sweep the closed sleeve along the upper arm, elbow and flexible
// forearm. The moving cross sections are perpendicular to the actual 3D
// tangent. Nothing is billboarded or scaled into a stack of intersecting rods.
function arm(base){
  // Faces share positions but carry separate inks. A narrow bevel keeps
  // the profile legible when the light catches the side of the robot.
  const path=[[-.8,-1],[.8,-1],[1,-.8],[1,.64],[.72,1],[-.72,1],[-1,.64],[-1,-.8]];
  const segments=13,forearm=10,sides=path.length,last=segments+1+forearm;
  const stride=2*sides;
  const geo=new T.BufferGeometry(),indices=[];
  const xyz=new T.Float32BufferAttribute(new Float32Array((last+1)*stride*3),3);
  const rgb=new T.Float32BufferAttribute(new Float32Array(xyz.array.length),3);
  for(let j=0;j<sides;j++){
    for(let i=0;i<last;i++){
      const n=i*stride+2*j,m=n+1;
      indices.push(n,m,n+stride,m,m+stride,n+stride);
    }
    if(j>0 && j<sides-1){
      const k=last*stride;
      indices.push(0,2*j+2,2*j,k,k+2*j,k+2*j+2);
    }
  }
  geo.setIndex(indices);geo.setAttribute('position',xyz);geo.setAttribute('color',rgb);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}));
  mesh.name='Sleeve';mesh.frustumCulled=false;base.add(mesh);
  const tones=['#345789','#395F92','#476C9D','#4975AE','#527DB6','#8DB1DB','#AFCDF1','#557CAB'].map(c=>new T.Color(c));
  const a=v(),b=v(),dir=v(),side=v(),normal=v(),p=v(),start=v(),end=v(),n=v();
  const rotation=new T.Quaternion(),initial=v();
  for(let k=0;k<rgb.count;k++)tones[(k%stride)>>1].toArray(rgb.array,k*3);
  function section(i,origin,tangent){
    rotation.setFromUnitVectors(a,tangent);
    normal.copy(initial).applyQuaternion(rotation);
    side.crossVectors(normal,tangent);
    const radius=9.4-1.6*i/last;
    for(let j=0;j<sides;j++){
      for(let f=0;f<2;f++){
        const k=i*stride+2*j+f,[x,y]=path[(j+f)%sides];
        n.copy(side).multiplyScalar(x).addScaledVector(normal,y*.89);
        xyz.setXYZ(k,origin.x+n.x*radius,origin.y+n.y*radius,origin.z+n.z*radius);
      }
    }
  }
  return (shoulder,elbow,wrist,phase,secondary)=>{
    a.subVectors(elbow,shoulder);b.subVectors(wrist,elbow);
    const bend=Math.min(45,.82*Math.min(a.length(),b.length()));
    a.normalize();b.normalize();
    initial.copy(near).addScaledVector(a,-a.dot(near));
    if(initial.lengthSq()<1e-8)initial.copy(right);
    initial.normalize().applyAxisAngle(a,-.31);
    start.copy(elbow).addScaledVector(a,-bend);
    end.copy(elbow).addScaledVector(b,bend);
    section(0,shoulder,a);
    for(let i=0;i<=segments;i++){
      const t=i/segments,u=1-t;
      p.copy(start).multiplyScalar(u*u).addScaledVector(elbow,2*u*t).addScaledVector(end,t*t);
      dir.lerpVectors(a,b,t).normalize();
      section(i+1,p,dir);
    }
    // A broad travelling flex lags behind the hand. Both the displacement
    // and its derivative vanish at the elbow fillet and at the wrist.
    const span=end.distanceTo(wrist);
    const amplitude=Math.min(11,span*.085)*(secondary?.76+.35*phase:.36+.6*phase);
    for(let i=1;i<=forearm;i++){
      const t=i/forearm,angle=t*Math.PI;
      p.lerpVectors(end,wrist,t).addScaledVector(up,-amplitude*Math.sin(angle)**2);
      dir.copy(b).multiplyScalar(span).addScaledVector(up,-Math.PI*amplitude*Math.sin(2*angle)).normalize();
      section(segments+1+i,p,dir);
    }
    xyz.needsUpdate=true;
  };
}
