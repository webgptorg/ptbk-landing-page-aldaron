import {setPrintFont} from './lettering.js';
import {pickRobotHead} from './pickRobot.js';
import {flightPose} from './flightPose.js';
import {sheetShadows} from './fallingSheet.js';
import {frameOrbit} from './frameOrbit.js';
import {grainSurfaces,startGrain} from './grain.js';
import {T,v,group,release,ease} from './kit.js';
import {right,up,near,floorAt,bounds} from './space.js';
import {robot} from './robot.js';
import {parcel} from './parcel.js';
import {devices} from './devices.js';
import {papers} from './papers.js';
import {implement} from './implements.js';
import {emphasis,effects} from './effects.js';
import {animateAction} from './motion.js';
import {makeLoupe} from './loupe.js';
import {raster} from './raster.js';

// Overscan below the floor keeps the soft reflection inside the canvas.
const normalHeight=441;
// Fit moving props at their highest pose without moving the live camera
// again when a sheet, the slate or the location marker rises.
const peakTime={'09':2700,'01':2400,'16':1,'07':2400,'10':2400,'11':1660,'13':1540};
const sizes={
  '01':[222,350],'02':[153,357],'03':[261,354],'04':[226,362],
  '05':[258,340],'06':[271,359],'07':[227,345],'08':[276,357],
  '09':[190,354],'10':[224,356],'11':[260,355],'12':[214,355],
  '13':[229,361],'14':[193,360],'15':[231,348],'16':[216,350],'17':[257,350],
};
export function buildModel(scene,id,locale='cs') {
  const prop=id==='13'?parcel():devices(id,locale)??papers(id,locale);
  const tool=implement(id,locale);
  grainSurfaces(prop.root);grainSurfaces(tool.root,'enamel');
  const anchor=group(scene),body=group(anchor);
  body.add(prop.root);scene.add(tool.root);
  prop.update(2400,1);
  const dim=bounds(body);
  const sheets=[];
  prop.root.traverse(node=>{if(node.userData.fallingSheet)sheets.push(node);});
  const [width,bottom]=sizes[id];
  const size=Math.min(width/dim.w,(bottom-41)/dim.h);
  body.scale.setScalar(size);
  const lens=id==='01'?makeLoupe(tool,body):null;
  const effect=effects(scene,id,prop);
  const marks=emphasis(anchor,prop.root,id,(dim.left-400)*size,dim.w*size);
  const align=(left,fit=1)=>{
    const unit=size*fit;
    body.scale.setScalar(unit);
    const originX=left-(dim.left-400)*unit, originY=bottom-(dim.bottom-325)*unit;
    anchor.position.copy(floorAt(originX,originY));
    anchor.updateMatrixWorld(true);
    marks.move(999);
  };
  return {id,prop,tool,effect,lens,marks,sheets,anchor,align,width:size*dim.w,dispose(){
    release(anchor);release(tool.root);release(effect.fx);
  }};
}
// Default diagonal view has equal X, Y, Z foreshortening. The optional orbit
// parameter moves the camera only, so the 3D assembly can be inspected.
export function positionCamera(camera,pad,angle=0,elevation=0,drift=0){
  // Rotate around the centre of the composition, then track just a little
  // with the scroll. The feet and the reflected world share this projection.
  const pivot=v().addScaledVector(right,-120).addScaledVector(up,138).addScaledVector(near,100);
  const q=new T.Quaternion().setFromAxisAngle(v(0,1,0),angle*Math.PI/180)
      .multiply(new T.Quaternion().setFromAxisAngle(right,-elevation*Math.PI/180));
  const focus=pivot.clone().sub(pivot.applyQuaternion(q))
      .addScaledVector(up.clone().applyQuaternion(q),drift);
  camera.left=-400-pad;camera.right=185;camera.top=341;camera.bottom=341-normalHeight;
  camera.position.copy(focus).addScaledVector(near.clone().applyQuaternion(q),1400);
  camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function surface(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl){canvas.dataset.renderer='cpu-3d';return raster(canvas);}
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  canvas.dataset.renderer='webgl2';
  return {size:(w,h)=>renderer.setSize(w,h,false),render:(scene,camera)=>renderer.render(scene,camera),dispose:()=>renderer.dispose()};
}
// The orthographic projection of the floor is affine. Paint its two axes
// behind the cached reflections so the joints stay fixed during an orbit.
function ground(floor,camera,mascot){
  const {width,height}=floor;
  const origin=v().project(camera),x=v(1,0,0).project(camera).sub(origin),z=v(0,0,1).project(camera).sub(origin);
  const cx=(1+origin.x)*width/2,cy=(1-origin.y)*height/2;
  const a=x.x*width/2,b=-x.y*height/2,c=z.x*width/2,d=-z.y*height/2;
  if(a*d-b*c<=0)return;
  // Fade the last tile out before reaching the edge of a panned canvas.
  const radius=Math.min(170,Math.min(cx,width-cx)/Math.hypot(a,c),Math.min(cy,height-cy)/Math.hypot(b,d));
  if(radius<1)return;
  const ctx=floor.getContext('2d');
  ctx.save();
  ctx.setTransform(a,b,c,d,cx,cy);
  ctx.globalCompositeOperation='destination-over';
  ctx.fillStyle='rgba(20,50,94,.22)';
  for(const name of ['Ankle.L','Ankle.R']){
    const foot=mascot.bones[name].getWorldPosition(v());
    ctx.fillRect(foot.x-23,foot.z-23,46,46);
  }
  const shade=ctx.createRadialGradient(0,0,0,0,0,Math.min(radius,104));
  shade.addColorStop(0,'rgba(39,76,127,.13)');
  shade.addColorStop(1,'rgba(39,76,127,0)');
  ctx.fillStyle=shade;
  ctx.fillRect(-104,-104,208,208);
  const grout=ctx.createRadialGradient(0,0,0,0,0,radius);
  grout.addColorStop(0,'rgba(57,98,154,.25)');
  grout.addColorStop(.52,'rgba(57,98,154,.14)');
  grout.addColorStop(1,'rgba(57,98,154,0)');
  ctx.strokeStyle=grout;
  ctx.lineWidth=1.8;
  ctx.beginPath();
  for(let i=-2;i<=2;i++){
    const t=i*58;
    ctx.moveTo(-radius,t);ctx.lineTo(radius,t);
    ctx.moveTo(t,-radius);ctx.lineTo(t,radius);
  }
  ctx.stroke();
  ctx.restore();
}
export function studio(art,stage,locale){
  setPrintFont(art);
  const canvas=document.createElement('canvas'),floor=document.createElement('canvas');
  floor.dataset.reflection='';art.replaceChildren(floor,canvas);
  const renderer=surface(canvas),mirror=raster(floor);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-400,160,325,-65,1,4000);
  const mascot=robot(scene);
  let travelling=false;
  // Paused scenes also need one redraw when their final textures arrive.
  const stopGrain=startGrain(()=>{
    dirty=true;
    draw();
    canvas.dataset.textured='';
  });
  let current,now=2400,pose={},blink=1,rays=999,dirty=true,pad=36;
  let bufferHeight=normalHeight,topMargin=0,extraRight=0;
  let reframe=true,azimuth=0,elevation=0,drift=0,turn=0,liftView=0,left=0;
  let panX=0,panY=0;
  let reflectedLift=-1,reflectedYaw=0,reflectedPitch=0,reflectedDrift=0;
  const orbit=Math.max(-36,Math.min(36,Number(new URLSearchParams(location.search).get('orbit'))||0));
  function layout() {
    const rect=art.getBoundingClientRect();
    if(!rect.width||!current)return;
    const unit=rect.width/560;
    const seam=stage.getBoundingClientRect().left;
    // The full-width stage also appears on portrait tablets. Follow its
    // actual left edge so props spill into the text column only in split view.
    const wide=seam>1;
    const spill=Math.min(40,Math.max(23,innerWidth*.024));
    left=wide?(seam-rect.left-spill)/unit:Math.min(30,145-current.width/2);
    if(!wide && current.id==='02')left=-19;
    // Keep the robot in reach even on ultrawide and very short viewports.
    left=Math.max(-52,Math.min(left,wide?10:30));
    const overflow=['01','10','09'].includes(current.id);
    // Leave room for escaped sheets on both sides. On phones keep the
    // calculator separate from the totals and the wrist off the counter.
    const invoice=current.id==='09',mail=current.id==='10';
    if(wide&&overflow)left=Math.max(left,invoice?-17:-11);
    if(!wide && overflow)left=invoice?15:mail?38:51;
    if(!wide && ['06','16'].includes(current.id))left=-19;
    // Make room for the measuring tape and the warehouse map.
    if(current.id==='17'||current.id==='08')left=Math.min(left,-24);
    const fit=wide ? 1 : invoice ? .81 : mail ? .91 : 1;
    if(!wide && invoice)left=Math.max(left,Math.ceil(131*fit-rect.left/unit));
    current.align(left,fit);
    pad=Math.ceil(Math.max(36,-left+48));
    const light=current.id==='15';
    if(overflow)pad=Math.max(pad,Math.ceil(133-left));
    if(light)pad=Math.max(pad,Math.ceil(322-left));
    // Orbit can send the lamp pool upwards or to the opposite edge.
    // Allocate just the overscan that's actually visible on this page.
    const turningLight=light&&(turn||liftView||orbit);
    const availableRight=Math.ceil(Math.max(0,(innerWidth-rect.left)/unit-585));
    const availableTop=Math.ceil(Math.max(0,rect.top+window.scrollY)/unit);
    topMargin=invoice?34:turningLight?Math.min(300,availableTop):0;
    extraRight=turningLight?Math.min(265,availableRight):0;
    bufferHeight=(light?(turningLight?684:560):normalHeight)+topMargin;
    const width=585+pad+extraRight;
    art.style.setProperty('--fade-start',(pad+245)/width*100+'%');
    art.style.setProperty('--fade-end',(pad+284)/width*100+'%');
    reframe=true;
    for(const c of [canvas,floor]){
      c.style.width=width/560*100+'%';c.style.height=bufferHeight/390*100+'%';
      c.style.left=-pad/560*100+'%';c.style.top=-(16+topMargin)/390*100+'%';
    }
    const targetDensity=canvas.dataset.renderer==='webgl2'?Math.min(2.7,Math.max(1.3,devicePixelRatio)*unit):Math.max(1.4,Math.min(2.5,2.1*unit));
    const density=Math.min(targetDensity,Math.sqrt(2950000/(width*bufferHeight)));
    renderer.size(Math.round(width*density),Math.round(bufferHeight*density));
    mirror.size(width,bufferHeight);
    dirty=true;
  }
  function draw(){
    if(!canvas.width||art.closest('[hidden]'))return;
    if(!current)return;
    animateAction(current,mascot,now,pose,blink);
    current.marks.move(rays,orbit+azimuth+turn);
    if(reframe){
      positionCamera(camera,pad,orbit+azimuth+turn,elevation+liftView,drift);
      camera.top+=topMargin;camera.right+=extraRight;
      camera.bottom=camera.top-bufferHeight;
      camera.updateProjectionMatrix();
      const tilted=!!(orbit||turn||liftView);
      if(tilted||panX||panY) {
        const peak=peakTime[current.id];
        if(peak)animateAction(current,mascot,peak,pose,blink);
        current.marks.move(285,orbit+azimuth+turn);
        frameOrbit(camera,scene,pad,left,orbit+turn,panX,panY,tilted);
        if(peak)animateAction(current,mascot,now,pose,blink);
        current.marks.move(rays,orbit+azimuth+turn);
      }
      reframe=false;
    }
    // While the character is in the foreground keep only the original prop
    // and its own reflection here. The travelling pass uses the same rig.
    const actors=[mascot.base,current.tool.root,current.effect.fx];
    const visible=actors.map(o=>o.visible);
    if(travelling)actors.forEach(o=>o.visible=false);
    const lift=current.id==='02'?Math.min(2180,now):current.id==='08'?Math.min(2360,now):
        current.sheets.reduce((sum,page)=>sum+page.userData.fallingSheet.contact,0);
    if(dirty || reflectedLift!==lift) {
      // The floor is sampled from the reflected world, faded by distance
      // from y=0. Re-sample it while the forks move or a page lands.
      const hidden=[current.tool.root,current.effect.fx,current.marks.rays];
      const visibility=hidden.map(o=>o.visible);
      hidden.forEach(o=>o.visible=false);
      mirror.render(scene,camera,true);
      if(mascot.base.visible)ground(floor,camera,mascot);
      sheetShadows(floor,camera,current.sheets);
      hidden.forEach((o,i)=>o.visible=visibility[i]);
      dirty=false; reflectedLift=lift; reflectedYaw=azimuth; reflectedPitch=elevation; reflectedDrift=drift;
    }
    if(!travelling)current.lens?.(camera,now);
    renderer.render(scene,camera);
    if(!art.hasAttribute('data-painted'))art.dataset.painted='';
    if(travelling)actors.forEach((o,i)=>o.visible=visible[i]);
  }
  function select(id){
    if(current?.id===id){layout();return;}
    current?.dispose();
    current=buildModel(scene,id,locale);canvas.dataset.film=id;layout();
  }
  function contextRestored(){layout();draw();}
  canvas.addEventListener('webglcontextrestored',contextRestored);
  const neutral=v(0,221,0);
  function reference(){
    const rect=canvas.getBoundingClientRect();
    const p=neutral.clone().project(camera);
    return {x:rect.left+.5*(1+p.x)*rect.width,y:rect.top+.5*(1-p.y)*rect.height,unit:rect.height/bufferHeight};
  }
  function expression(next,t){
    pose=next;blink=next.blink;rays=next.rays;now=t;
    if(azimuth!==next.yaw||elevation!==next.pitch||drift!==next.drift){
      azimuth=next.yaw;elevation=next.pitch;drift=next.drift;
      reframe=true;
      dirty ||= Math.abs(reflectedYaw-azimuth)>.18||Math.abs(reflectedPitch-elevation)>.12
          || Math.abs(reflectedDrift-drift)>.4;
    }
    draw();
  }
  function inspect(yaw,pitch,x=0,y=0){
    if(turn===yaw&&liftView===pitch&&panX===x&&panY===y)return;
    const fitLight=current?.id==='15'&&!!(turn||liftView)!==!!(yaw||pitch);
    turn=yaw;liftView=pitch;panX=x;panY=y;
    if(fitLight)layout();
    reframe=true;
    dirty=true;draw();
  }
  const centre=v(0,164,0);
  function origin(){
    const rect=canvas.getBoundingClientRect();
    const p=centre.clone().project(camera);
    return {x:rect.left+.5*(1+p.x)*rect.width,y:rect.top+.5*(1-p.y)*rect.height,
      scale:rect.height/(camera.top-camera.bottom),rotation:camera.quaternion.clone()};
  }
  function hitHead(x,y){
    return !travelling && pickRobotHead(scene,camera,mascot,canvas,x,y);
  }
  function detach(active){
    travelling=active;dirty=true;
    draw();
  }
  // Release the prop with the existing joint solver, then change to the
  // airborne pose. Both solvers share the same wrist and shoulder frames.
  function portrait(pass,view,t,eyes,x,y,reflection){
    const working=t<.14 && current;
    if(working){
      const blend=1-ease(t,0,.14);
      const job={...pose,engagement:(pose.engagement??1)*blend,release:blend};
      for(const field of ['x','y','eyesX','eyesY','tracking','idle'])job[field]=(job[field]||0)*blend;
      animateAction(current,mascot,now,job,1+(blink-1)*blend);
    }else{
      flightPose(mascot,Math.max(0,(t-.14)/.86),eyes,x,y);
    }
    const hide=current?[current.anchor,current.effect.fx,...(working?[]:[current.tool.root])]:[];
    const state=hide.map(node=>node.visible);
    hide.forEach(node=>node.visible=false);
    pass.render(scene,view);
    reflection?.render(mascot.base,view,true);
    hide.forEach((node,i)=>node.visible=state[i]);
  }
  return {origin,detach,portrait,hitHead,select,reference,expression,orbit:inspect,software:canvas.dataset.renderer==='cpu-3d',resize(){layout();draw();},seek(t){now=t;draw();},

    destroy(){
      stopGrain();
      delete art.dataset.painted;
      canvas.removeEventListener('webglcontextrestored',contextRestored);
      current?.dispose();mascot.skeleton.dispose();release(mascot.base);renderer.dispose();mirror.dispose();art.replaceChildren();}
  };
}
