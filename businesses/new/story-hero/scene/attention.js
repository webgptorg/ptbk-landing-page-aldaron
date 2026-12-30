import {perlin} from './grain.js';
// Adapted from the earlier landing page's PromptbookRobotHead. The face is
// now a rigid body, so the pixels can lead the neck without warping the cube.
const clamp=(x,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,x));
const approach=(a,b,dt,tau)=>Math.abs(a-b)<.0008?b:b+(a-b)*Math.exp(-dt/tau);
const neutral=()=>({x:0,y:0,eyesX:0,eyesY:0,idle:0,tracking:0,blink:1,rays:999,yaw:0,pitch:0,drift:0});

export function attention({stage,poster,on,wake,reduce}) {
    let pose=neutral(), targetX=0,targetY=0,distance=0,scroll=0;
    let pointer=null,refresh=true,focus=false,hover=false,enter=-1e4;
    let elapsed=0,previous=0;
    function resample(){refresh=true;wake();}
    function track(e){
        if(!e.isPrimary||reduce.matches||e.pointerType==='touch')return;
        pointer={x:e.clientX,y:e.clientY};resample();
    }
    function clear(){pointer=null;resample();}
    function touch(e){
        if(e.touches.length!==1||reduce.matches)return clear();
        const t=e.touches[0];pointer={x:t.clientX,y:t.clientY};resample();
    }
    // Passive listeners leave native scrolling, pinch and carousel swipes alone.
    const options={passive:true,capture:true};
    on(document,'pointermove',track,options);
    on(document,'pointerdown',track,options);
    on(document,'pointercancel',e=>{if(e.pointerType!=='touch')clear();},options);
    on(document,'pointerup',e=>{if(e.pointerType==='pen')clear();},options);
    on(document.documentElement,'pointerleave',clear);
    on(window,'blur',clear);
    on(window,'resize',resample,options);
    on(window,'scroll',resample,{passive:true});
    on(document,'touchstart',touch,options);
    on(document,'touchmove',touch,options);
    on(document,'touchend',clear,options);
    on(document,'touchcancel',clear,options);
    on(poster,'pointerenter',e=>{
        if(e.pointerType==='mouse'||e.pointerType==='pen'){
            hover=true;enter=performance.now();track(e);
        }
    });
    on(poster,'pointerleave',()=>{hover=false;});
    on(poster,'focus',()=>{
        focus=poster.matches(':focus-visible');
        if(focus){enter=performance.now();resample();}
    });
    on(poster,'blur',()=>{focus=false;resample();});

    function sample(){
        const head=stage.reference();
        const dy=pointer?pointer.y-head.y:0, dx=pointer?pointer.x-head.x:0;
        const spanX=Math.max(48,Math.min(420*head.unit,dx<0?head.x:innerWidth-head.x));
        const spanY=Math.max(65,dy<0?Math.min(190*head.unit,head.y):335*head.unit);
        targetX=clamp(dx/spanX);
        targetY=pointer?clamp(dy/spanY):focus?-.45:0;
        distance=clamp(window.scrollY/Math.max(260,innerHeight*.54),0,1);
        refresh=false;
    }
    function update(now,autoplay){
        if(refresh)sample();
        const dt=previous?clamp(now-previous,0,80):16;
        previous=now;
        if(autoplay)elapsed+=dt;
        const p=pose;
        p.eyesX=approach(p.eyesX,targetX,dt,36);
        p.eyesY=approach(p.eyesY,targetY,dt,36);
        p.tracking=approach(p.tracking,pointer?1:0,dt,105);
        p.x=approach(p.x,targetX,dt,105);
        p.y=approach(p.y,targetY,dt,105);
        scroll=approach(scroll,distance,dt,105);
        const phase=elapsed*.001;
        p.idle=.72*Math.sin(phase*1.17)+.52*perlin(phase*.37,7.2);
        p.rays=hover||focus?Math.max(0,now-enter):999;
        const blink=elapsed%5300;
        p.blink=autoplay&&blink>5120?1-.94*Math.sin((blink-5120)*Math.PI/180):1;
        p.yaw=5.5*scroll;
        p.pitch=4.65*scroll;
        p.drift=24*scroll;
        return p;
    }
    function busy(){
        return refresh||pose.tracking!==(pointer?1:0)||pose.x!==targetX||pose.y!==targetY||distance!==scroll||pose.rays<620;
    }
    function reset(){
        previous=elapsed=scroll=0; pointer=null; hover=focus=false;
        refresh=true; pose=neutral();return pose;
    }
    return {update,busy,reset,resample,pause(){previous=0;refresh=true;}};
}
