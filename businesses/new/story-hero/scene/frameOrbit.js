import {T,v} from './kit.js';
import {right} from './space.js';

// A turning cube sweeps a cylinder at its top and bottom. Include those
// rings at the extrema of the neck tilt when fitting the camera, so looking
// up after a drag cannot crop the head or make the camera track the gaze.
const headEnvelope=[];
const radius=78.2*Math.SQRT2+1;
for(const pitch of [-.29,-.15,0,.15,.29]){
  const neck=147+Math.max(0,68.4*Math.tan(Math.abs(pitch))-10);
  for(const height of [0,156.4])for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    const p=v(radius*Math.cos(a),height,radius*Math.sin(a)).applyAxisAngle(right,pitch);
    p.y+=neck;
    headEnvelope.push(p);
  }
}
const projected=v();

// Tight bounds of the posed subjects in the rotated camera's coordinate
// system. Only run this pass during manual inspection. The same projection
// is then used for the depth-tested art, printed labels and floor reflection.
const modelView=new T.Matrix4();
export function frameOrbit(camera,scene,pad,left,yaw,panX=0,panY=0,fit=true){
  scene.updateMatrixWorld(true);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const p of headEnvelope){
    projected.copy(p).applyMatrix4(camera.matrixWorldInverse);
    minX=Math.min(minX,projected.x);maxX=Math.max(maxX,projected.x);
    minY=Math.min(minY,projected.y);maxY=Math.max(maxY,projected.y);
  }
  scene.traverseVisible(mesh=>{
    if(mesh.userData.orbitPoints){
      modelView.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
      for(const point of mesh.userData.orbitPoints){
        projected.copy(point).applyMatrix4(modelView);
        minX=Math.min(minX,projected.x);maxX=Math.max(maxX,projected.x);
        minY=Math.min(minY,projected.y);maxY=Math.max(maxY,projected.y);
      }
    }
    if(!mesh.isMesh||mesh.userData.edge||(mesh.userData.ignoreBounds&&!mesh.userData.fitOrbit))return;
    const e=modelView.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements;
    const a=mesh.geometry.attributes.position.array;
    for(let i=0;i<a.length;i+=3){
      const x=a[i],y=a[i+1],z=a[i+2];
      const u=e[0]*x+e[4]*y+e[8]*z+e[12],w=e[1]*x+e[5]*y+e[9]*z+e[13];
      minX=Math.min(minX,u);maxX=Math.max(maxX,u);
      minY=Math.min(minY,w);maxY=Math.max(maxY,w);
    }
  });
  const L=Math.max(-400-pad+36,left-410),R=151,B=-56,U=332;
  const scale=fit?Math.min(1,(R-L)/(maxX-minX),(U-B)/(maxY-minY)):1;
  // Centre the reverse view without changing framing near the isometric pose.
  const blend=Math.sin(yaw*Math.PI/360)**2;
  const x=blend*(L+R-(minX+maxX)*scale)/2;
  let dx=fit?Math.max(L-minX*scale,Math.min(R-maxX*scale,x)):0;
  let dy=fit?Math.max(B-minY*scale,Math.min(U-maxY*scale,0)):0;
  // Pan the orthographic view in artboard units. Keep the original framing
  // at rest and use only the room around the posed model for the offset.
  const room=(delta,low,high)=>delta<0?Math.max(delta,Math.min(0,low)):Math.min(delta,Math.max(0,high));
  dx+=room(panX,L-28-minX*scale-dx,156-maxX*scale-dx);
  dy+=room(-panY,-74-minY*scale-dy,337-maxY*scale-dy);
  camera.left=(camera.left-dx)/scale;camera.right=(camera.right-dx)/scale;
  camera.top=(camera.top-dy)/scale;camera.bottom=(camera.bottom-dy)/scale;
  camera.updateProjectionMatrix();
}
