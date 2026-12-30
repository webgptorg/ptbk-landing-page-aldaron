import {ease,arc,sat} from './kit.js';
import {faceRotation} from './space.js';
import {stride} from './flightPose.js';
const mix=(a,b,t)=>a+(b-a)*t;

// Switch while the character can still take off on screen. Base it on the
// projected centre rather than a fixed page offset (the mobile art is lower).
export function leaveHero(away,heroBottom,centreY,height,scale,scrollY){
    if(scrollY<=1)return false;
    const edge=Math.min(height*.32,Math.max(height*.17,scale*238));
    const gap=away?Math.min(92,height*.095):0;
    return heroBottom<height*.78+gap && centreY<edge+gap;
}

// A single position on this curve handles both directions. The arms release
// in the first 14%, before take-off. The character approaches the camera on
// the rising branch and recedes into the corner during the longer fall.
export function flightPath(t,source,target,viewport){
    const u=sat((t-.14)/.86);
    // Project the same stride the leg solver subtracts from the planted foot.
    // Keep the original camera orientation until both feet have pushed off.
    const delta=stride.clone().applyQuaternion((source.rotation??faceRotation).clone().invert());
    const walk=ease(u,0,.36)*source.scale;
    const startX=source.x+delta.x*walk,startY=source.y-delta.y*walk;
    const air=sat((u-.45)/.46);
    // Constant acceleration through most of the arc, with a soft catch at
    // the very end. A low ceiling shortens the rise on landscape phones.
    const time=air<.9 ? air/.95 : 1-(1-air)**2/.19;
    const depth=arc(air,0,.72),settle=arc(u,.89,1);
    const scale=mix(source.scale*(1+.155*depth),target.diameter/272,ease(air,.27,.96));
    const room=startY-196*source.scale-10;
    const lift=Math.min(172*source.scale,viewport.height*.235,Math.max(14,room));
    const apex=Math.min(startY-lift,target.y-10);
    const rise=Math.sqrt(startY-apex),fall=Math.sqrt(target.y-apex);
    const parabola=mix(-rise,fall,time);
    const arcY=air===0?startY:air===1?target.y:apex+parabola*parabola;
    // The arc bows towards the foreground and then settles in the dock.
    const sweep=Math.min(viewport.width*.11,74*source.scale)*4*time*(1-time);
    const x=mix(startX,target.x,time)-sweep;
    const y=arcY+Math.max(0,177*scale+6-arcY)*depth+settle*3;
    return {x,y,scale,turn:ease(u,.45,.83),focus:ease(u,.68,.91),
        contact:1-ease(air,0,.09),shadow:arc(air,0,.95),
        dock:ease(u,.76,.909),snap:1+.08*settle,clip:ease(u,.81,.91)};
}
