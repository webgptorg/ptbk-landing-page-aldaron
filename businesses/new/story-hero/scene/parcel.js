import {T,v,group,box,roundBox,decal,poly,rod} from './kit.js';
// The label, the tape seam and its torn end wrap three faces of one carton.
export function parcel(){
  const root=group();root.name='Zásilka';
  const edge='#243E62';
  const carton=box(root,0,64,0,151,128,151,['#FBC678','#EB9C44','#FFE2AA'],edge);
  const {color,position,normal:face}=carton.geometry.attributes;
  const c=new T.Color();
  for(let i=0;i<color.count;i++){
    const front=face.getZ(i)>.7,top=face.getY(i)>.7;
    const blend=top?.14*(position.getX(i)/151+.5)+.86*(position.getZ(i)/151+.5):.5-position.getY(i)/128;
    const start=top?'#FFE2AA':front?'#FFDB98':'#EB9C44',end=top?'#F6BE70':front?'#FBC678':'#E9A353';
    c.lerpColors(new T.Color(start),new T.Color(end),blend);
    color.setXYZ(i,c.r,c.g,c.b);
  }
  // Wrap the sealing tape over the +Z side, leaving the +X side
  // (the one facing the robot) clear for the shipping label.
  box(root,0,128.34,0,38,.64,151.1,'#FF9D3A',false).userData.finish='enamel';
  rod(root,[0,128.8,-75.5],[0,128.8,75.5],.73,'#BC6A2B');
  const end=group(root,0,128,75.9);end.userData.finish='enamel';
  poly(end,[[-19,0],[19,0],[19,-48],[13,-44],[9,-49],[3,-45],[-2,-50],[-8,-46],[-13,-50],[-19,-48]],0,.8,'#DA651D',false);
  box(end,0,-23,.45,1.5,46,.42,'#BE571D',false);
  // Local +Z points out of the paper. Ink, sweep and emitter share this frame.
  const label=group(root,76.1,74,3);
  label.rotation.y=Math.PI/2;
  roundBox(label,0,0,0,96,63,.95,3,'#FFFEF9',false);
  decal(label,0,0,.55,96,63,c=>{
    c.fillStyle='#456081';
    [32,45,38].forEach((w,i)=>c.fillRect(8,9+i*6,w,2.4));
    c.fillStyle='#E0EAF5';c.fillRect(66,6,21,19);
    c.fillStyle='#334C6A';[[69,9],[78,9],[69,17],[78,18]].forEach(([x,y])=>c.fillRect(x,y,5,5));
    c.fillStyle='#223853';let x=9;
    for(const w of [1.5,3,1.6,1.5,2.9,2,4,2.4,1.5,3,1.7,1.7,3.8,2,3,1.5,1.7]){
      c.fillRect(x,32,w,22);x+=w+2.35;
    }
  });
  const symbol=group(root,34,41,76.1);
  for(const x of [-9,9]){
    box(symbol,x,-1,0,3.6,19,1,'#794C24',false);
    poly(symbol,[[x-7,4],[x,14],[x+7,4]],0,1,'#794C24',false);
  }
  box(symbol,0,-15,0,34,2.6,.6,'#794C24',false);
  for(const [x,w] of [[-54,13],[-33,10],[-18,4]])box(root,x,18,76,w,2.3,.5,'#BC7D37',false);
  const at=(x,t)=>v(x,-4-16*t,.9).applyQuaternion(label.quaternion).add(label.position);
  const target=t=>at(0,t);
  const barcode=t=>[at(-39,t),at(39,t)];
  const normal=()=>label.getWorldDirection(v());
  function aim(t,emitter,orientation){
    // Aim the scanner's local -X at the stripe centre. Vertical travel
    // and a slight wrist tilt share the downward sweep of the barcode.
    const n=normal(),across=v(1,0,0).transformDirection(label.matrixWorld);
    const vertical=v(0,1,0).transformDirection(label.matrixWorld);
    const axis=n.multiplyScalar(86).addScaledVector(across,35)
      .addScaledVector(vertical,25+12*t).normalize();
    const side=v().crossVectors(axis,vertical).normalize();
    orientation.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,v().crossVectors(side,axis),side));
    emitter.addScaledVector(axis,100);
  }
  return {root,update(){},target,barcode,normal,aim};
}
