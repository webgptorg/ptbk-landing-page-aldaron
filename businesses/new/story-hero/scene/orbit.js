// One captured pointer holds the current pose. Only the play bar swipes
// between films. The manual angle is independent of the scroll offset.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const principal=a=>((a+180)%360+360)%360-180;
export function orbitControl({on,poster,art,playline,stage,reduce,refresh,wake,swipe,activate,blocked=()=>false}){
  let press=null,tap=null,turn=0,lift=0,dirty=false;
  const active=()=>press!==null;
  const busy=()=>dirty;
  function draw(){
    dirty=false;
    stage.orbit(turn,lift);
  }
  function move(e){
    if(!press||e.pointerId!==press.id)return;
    const dx=e.clientX-press.x,dy=e.clientY-press.y;
    // Latch the drag even if the pointer returns to its starting point.
    if(!press.dragged){
      if(Math.hypot(dx,dy)<(press.touch?8:5))return;
      press.dragged=true;
      if(!press.bar)poster.dataset.rotating='';
    }
    if(press.bar)return;
    const yaw=principal(press.h-310*dx/press.width);
    const pitch=clamp(press.v+116*dy/press.width,-28,36);
    if(turn===yaw&&lift===pitch)return;
    turn=yaw;lift=pitch;
    dirty=true;
    wake();
  }
  function release(e){
    if(!press||(e?.pointerId!=null&&e.pointerId!==press.id))return;
    const ended=e?.type==='pointerup';
    if(ended)move(e);
    if(dirty)draw(); // A quick flick can end before the next animation frame.
    const {bar,touch,x,y}=press;
    tap=ended&&!press.dragged?press:null;
    press=null;
    delete poster.dataset.rotating;
    if(ended&&bar&&touch){
      const dx=e.clientX-x,dy=e.clientY-y;
      if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5){
        swipe(dx<0?1:-1);
        return;
      }
    }
    refresh();
  }
  // A second finger can land outside the illustration during a pinch.
  on(document,'pointerdown',e=>{
    if(press?.touch&&e.pointerType==='touch'&&!e.isPrimary)release();
  },{capture:true});
  on(poster,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||press)return;
    tap=null;
    if(blocked())return;
    const touch=e.pointerType==='touch',bar=playline.contains(e.target);
    const width=art.getBoundingClientRect().width;
    // Sample the frame under the pointer before the robot can change its gaze.
    const head=!bar&&stage.hitHead(e.clientX,e.clientY);
    press={id:e.pointerId,x:e.clientX,y:e.clientY,h:turn,v:lift,width:Math.max(300,width),touch,bar,head,dragged:false};
    poster.setPointerCapture(e.pointerId);
    refresh();
  });
  on(poster,'pointermove',move);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(poster,name,release);
  function hover(e){
    if(press||e.pointerType==='touch')return;
    poster.toggleAttribute('data-on-robot',!playline.contains(e.target)&&stage.hitHead(e.clientX,e.clientY));
  }
  on(poster,'pointermove',hover);
  on(poster,'pointerup',hover);
  on(poster,'pointerleave',()=>poster.removeAttribute('data-on-robot'));
  on(window,'blur',release);
  on(document,'visibilitychange',()=>{if(document.hidden)release();});
  on(reduce,'change',release);
  on(document,'keydown',e=>{
    if(e.key!=='Escape'||(!press&&!turn&&!lift)||document.fullscreenElement||blocked()||e.defaultPrevented)return;
    turn=lift=0;
    draw();
    if(press)release();else refresh();
  },{capture:true});
  function activateTap(){
    const {head}=tap;
    tap=null;
    activate(head);
  }
  // Browsers can drop the synthetic click immediately after a flick. Consume
  // a completed tap once at touchend and prevent a click through the new UI.
  on(poster,'touchend',e=>{
    if(!tap?.touch||e.touches.length||!e.cancelable)return;
    e.preventDefault();
    activateTap();
  },{passive:false});
  on(poster,'click',e=>{
    if(!e.detail)activate(false); // Keyboard activation of the film button.
    else if(tap)activateTap();
  });
  return {draw,active,busy,release};
}
