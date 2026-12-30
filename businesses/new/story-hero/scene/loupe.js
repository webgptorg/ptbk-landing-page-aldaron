import {T,v} from './kit.js';
import {raster} from './raster.js';

// A second orthographic pass, confined to the aperture. UVs follow the actual
// three-dimensional rim, so the view through the glass stays upright as the
// handle turns. The receipt and its printed ink remain in object space.
export function makeLoupe(tool,subject){
  const film=document.createElement('canvas'),render=raster(film);
  render.size(116,116);
  const texture=new T.CanvasTexture(film);
  texture.colorSpace=T.SRGBColorSpace;
  const glass=new T.Mesh(new T.CircleGeometry(21.54,48),
    new T.MeshBasicMaterial({map:texture,alphaTest:.1,side:T.DoubleSide}));
  glass.position.set(-tool.length,0,.2);tool.root.add(glass);
  const detail=new T.OrthographicCamera(-1,1,1,-1,1,4000);
  const pos=glass.geometry.attributes.position,uv=glass.geometry.attributes.uv;
  const p=v(),center=v(),look=v();
  return function update(camera,ms){
    glass.visible=ms>470&&ms<2160;
    if(!glass.visible)return;
    const gain=1+.32*Math.min(1,(ms-470)/345,(2160-ms)/390);
    const radius=21.55*tool.root.scale.x/gain;
    glass.getWorldPosition(center);
    detail.quaternion.copy(camera.quaternion);
    camera.getWorldDirection(look);
    detail.position.copy(center).addScaledVector(look,-1400);
    detail.left=detail.bottom=-radius;detail.right=detail.top=radius;
    detail.updateProjectionMatrix();detail.updateMatrixWorld();
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(glass.matrixWorld).project(detail);
      uv.setXY(i,.5+.5*p.x/gain,.5+.5*p.y/gain);
    }
    uv.needsUpdate=true;
    render.render(subject,detail);
    texture.needsUpdate=true;
  };
}
