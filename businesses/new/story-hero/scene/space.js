import {T,v} from './kit.js';
export const right=v(1,0,-1).normalize(),up=v(-1,2,-1).normalize(),near=v(1,1,1).normalize();
export const faceRotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,near));
// The source artboard is 560 x 390. One model unit projects to one artboard
// unit along a screen axis. (400,325) is the centre of the robot's footprint.
export const point=(x,y,d=0)=>v().addScaledVector(right,x-400).addScaledVector(up,325-y).addScaledVector(near,d);
export const floorAt=(x,y)=>point(x,y,Math.SQRT2*(y-325));
export const sx=p=>400+p.dot(right),sy=p=>325-p.dot(up);
export function bounds(root){
  root.updateWorldMatrix(true,true);
  const p=v();
  let left=Infinity,top=Infinity,bottom=-Infinity,end=-Infinity;
  root.traverseVisible(mesh=>{
    if(!mesh.geometry||mesh.userData.ignoreBounds||mesh.userData.edge)return;
    const attr=mesh.geometry.attributes.position;
    for(let i=0;i<attr.count;i++){
      p.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
      const x=sx(p),y=sy(p);
      left=Math.min(x,left);top=Math.min(y,top);bottom=Math.max(y,bottom);end=Math.max(x,end);
    }
  });
  return {left,top,bottom,end,w:end-left,h:bottom-top};
}
