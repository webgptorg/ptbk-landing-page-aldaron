import {T,v,group,cyl,roundBox} from './kit.js';
import {faceRotation} from './space.js';

const ice='#EAF4FF',frost='#ADCDF3',steel='#5984BE',ink='#244D80';
export const inset=16;

// +X points from the grip back toward the wrist, Y separates the jaws.
// Z can therefore follow a pencil shaft, or run along the rim of a page.
export function gripFrame(outward,closing){
  const x=outward.clone().normalize(),z=v().crossVectors(x,closing).normalize();
  const y=v().crossVectors(z,x);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}

// One opposing thumb and two fingers. The dark lower lining is the contact
// surface. The rounded backs give a readable profile even at small sizes.
function digit(parent,z,width,front){
  const shape=new T.Shape();
  shape.moveTo(-2,0);
  shape.lineTo(0,0);
  shape.quadraticCurveTo(2.5,0,2.5,2.6);
  shape.quadraticCurveTo(2,7,-4,7.6);
  shape.lineTo(-13.7,7.6);
  shape.quadraticCurveTo(-20,7.6,-21,3.8);
  shape.quadraticCurveTo(-21.8,1.3,-19.2,1.3);
  shape.lineTo(-10,1.3);
  shape.lineTo(-2,0);
  const geo=new T.ExtrudeGeometry(shape,{depth:width-1.6,bevelThickness:.8,bevelSize:.72,bevelSegments:2,curveSegments:5});
  geo.translate(0,0,z-width/2+.8);
  const n=geo.attributes.normal,colors=[];
  const light=new T.Color(ice),base=new T.Color(front?frost:'#8FB5E1'),side=new T.Color(steel);
  for(let i=0;i<n.count;i++){
    const c=side.clone().lerp(base,Math.abs(n.getZ(i))).lerp(light,Math.max(0,n.getY(i)));
    colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  parent.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true})));
  roundBox(parent,-14.5,.87,z,10.8,1.74,width-.8,.84,ink,false);
}

export function gripper(wrist){
  const hand=group(wrist),upper=group(hand),lower=group(hand);
  hand.name='Gripper';
  hand.userData.rest=faceRotation.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.34,-.26,.23,'YXZ')));
  hand.quaternion.copy(hand.userData.rest);
  // A rounded swivel hides the sleeve end. The little pin is visible on
  // both sides so a turn of the camera never exposes an empty pivot.
  const cuff=cyl(hand,4,0,0,9.3,9.3,9,ink,false,28);
  cuff.rotation.z=Math.PI/2;
  roundBox(hand,0,0,0,14,20,17,6.8,[steel,ink,frost],false);
  for(const s of [-1,1]){
    cyl(hand,.5,0,8.5*s,5.25,5.25,2,ink,false,24).rotation.x=Math.PI/2;
    cyl(hand,.5,0,9.6*s,3.1,3.1,1,ice,false,24).rotation.x=Math.PI/2;
  }
  digit(upper,-4.5,7.5,false);
  digit(upper,4.5,7.5,true);
  digit(lower,0,12.8,true);
  lower.rotation.x=Math.PI;
  hand.pinch=(radius,open=0,pressure=0,tap=false)=>{
    // The tips pivot open for the approach and close against the real
    // thickness of the object. A single extended jaw can also press a key.
    const gap=Math.max(.35,radius);
    const key=Number(tap);
    upper.position.set(-1.5-3.5*key,gap*(1-key)-.8*key,0);
    lower.position.set(-1.5+3.5*key,-gap*(1-key)-1.5*key,0);
    upper.rotation.z=-open*.21*(1-key);
    lower.rotation.z=-.35*key-open*.21*(1-key);
    upper.scale.z=1-.30*key;
    lower.scale.x=1-.32*key;
    cuff.scale.y=1+.09*pressure;
  };
  hand.pinch(3,.45);
  return hand;
}
