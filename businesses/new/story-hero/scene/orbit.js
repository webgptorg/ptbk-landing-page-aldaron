// Mouse and pen hold the current pose during a drag. A tap remains a
// normal click. The manual angle is independent of the scroll offset.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const principal=a=>((a+180)%360+360)%360-180;
export function orbitControl({on,poster,art,playline,stage,reduce,refresh,wake,blocked=()=>false}){
  let press=null,turn=0,lift=0,dragged=false,dirty=false;
  const active=()=>press!==null;
  const busy=()=>dirty;
  function draw(){
    dirty=false;
    stage.orbit(turn,lift);
  }
  function release(e){
    if(!press||(e?.pointerId!=null&&e.pointerId!==press.id))return;
    if(dirty)draw(); // A quick flick can end before the next animation frame.
    press=null;
    delete poster.dataset.rotating;
    refresh();
  }
  on(poster,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||press||blocked())return;
    dragged=false;
    if(e.pointerType==='touch'||playline.contains(e.target))return;
    const width=art.getBoundingClientRect().width;
    press={id:e.pointerId,x:e.clientX,y:e.clientY,h:turn,v:lift,width:Math.max(300,width)};
    poster.setPointerCapture(e.pointerId);
    poster.dataset.rotating='';
    refresh();
  });
  on(poster,'pointermove',e=>{
    if(!press||e.pointerId!==press.id)return;
    const dx=e.clientX-press.x,dy=e.clientY-press.y;
    if(!dragged&&dx*dx+dy*dy<25)return;
    dragged=dirty=true;
    turn=principal(press.h-310*dx/press.width);
    lift=clamp(press.v+116*dy/press.width,-28,36);
    wake();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(poster,name,release);
  on(window,'blur',release);
  on(document,'visibilitychange',()=>{if(document.hidden)release();});
  on(reduce,'change',release);
  on(document,'keydown',e=>{
    if(e.key!=='Escape'||(!press&&!turn&&!lift)||document.fullscreenElement||blocked()||e.defaultPrevented)return;
    if(press)dragged=true;
    turn=lift=0;
    draw();
    if(press)release();else refresh();
  },{capture:true});
  on(poster,'click',e=>{
    if(dragged&&e.detail){
      dragged=false;e.preventDefault();e.stopImmediatePropagation();
    }
  },{capture:true});
  return {draw,active,busy,release};
}
