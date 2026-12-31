// The poster is a normal play button until a right drag or a double tap
// unlocks inspection. Keep the two inputs independent on hybrid devices.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const principal=a=>((a+180)%360+360)%360-180;
const doubleTapMs=300, doubleTapRadius=28;

export function orbitControl({on,poster,art,playline,stage,reduce,refresh,wake,swipe,activate,blocked=()=>false}){
  let press=null,tap=null,pending=null;
  let turn=0,lift=0,panX=0,panY=0,dirty=false;
  const active=()=>press!==null;
  const busy=()=>dirty;
  function draw(){
    dirty=false;
    stage.orbit(turn,lift,panX,panY);
  }
  function cancelTap(){
    if(pending)clearTimeout(pending.timer);
    pending=null;
  }
  function move(e){
    if(!press||e.pointerId!==press.id)return;
    const dx=e.clientX-press.x,dy=e.clientY-press.y;
    // A locked drag must not turn into a click, even on a round trip.
    if(!press.dragged){
      if(Math.hypot(dx,dy)<(press.touch?8:5))return;
      press.dragged=true;
      if(press.pan)poster.dataset.mouseOrbit='';
      if(press.pan||press.rotate)poster.dataset.rotating='';
    }
    if(press.pan){
      const x=clamp(press.panX+560*dx/press.width,-60,60);
      const y=clamp(press.panY+560*dy/press.width,-48,48);
      if(panX===x&&panY===y)return;
      panX=x;panY=y;
    }else if(press.rotate){
      const yaw=principal(press.h-310*dx/press.width);
      const pitch=clamp(press.v+116*dy/press.width,-28,36);
      if(turn===yaw&&lift===pitch)return;
      turn=yaw;lift=pitch;
    }else return;
    dirty=true;
    wake();
  }
  function release(e){
    if(!press||(e?.pointerId!=null&&e.pointerId!==press.id))return;
    const ended=e?.type==='pointerup';
    if(ended)move(e);
    if(dirty)draw(); // A quick flick can end before the next animation frame.
    const {bar,touch,x,y}=press;
    tap=ended&&!press.pan&&!press.dragged?press:null;
    if(tap)tap.quick=e.timeStamp-press.start<=doubleTapMs;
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
  function cancel(){
    cancelTap();
    tap=null;
    release();
  }
  // An unrelated contact must never complete a double tap. A second
  // finger can land outside the illustration during a pinch.
  on(document,'pointerdown',e=>{
    if(!e.isPrimary||e.pointerType!=='touch'||!art.contains(e.target))cancelTap();
    if(press?.touch&&e.pointerType==='touch'&&!e.isPrimary)cancel();
  },{capture:true});
  on(poster,'pointerdown',e=>{
    if(!e.isPrimary||press||blocked())return;
    const touch=e.pointerType==='touch',drawing=art.contains(e.target);
    const pan=drawing&&!touch&&e.button===2;
    if(e.button!==0&&!pan)return;
    const bar=playline.contains(e.target),x=e.clientX,y=e.clientY;
    const second=!!pending&&Math.hypot(x-pending.x,y-pending.y)<=doubleTapRadius;
    cancelTap();
    tap=null;
    const rotate=drawing&&!pan&&poster.hasAttribute(touch?'data-touch-orbit':'data-mouse-orbit');
    const width=Math.max(300,art.getBoundingClientRect().width);
    // Sample the frame under the pointer before the robot can change its gaze.
    const head=!bar&&!pan&&stage.hitHead(x,y);
    press={
      id:e.pointerId,start:e.timeStamp,x,y,h:turn,v:lift,panX,panY,width,
      touch,bar,drawing,head,pan,rotate,second,dragged:false,
    };
    poster.setPointerCapture(e.pointerId);
    refresh();
  });
  // Some browsers open their menu on button down, before the first move.
  on(poster,'contextmenu',e=>{
    if(e.button===2&&e.pointerType!=='touch'&&(press?.pan||art.contains(e.target)))e.preventDefault();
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
  on(window,'blur',cancel);
  on(document,'visibilitychange',()=>{if(document.hidden)cancel();});
  on(reduce,'change',cancel);
  on(window,'scroll',()=>{
    cancelTap();
    delete poster.dataset.touchOrbit;
  },{passive:true});
  function lock(){
    delete poster.dataset.mouseOrbit;
    delete poster.dataset.touchOrbit;
  }
  on(document,'keydown',e=>{
    cancelTap();
    if(e.key!=='Escape'||document.fullscreenElement||blocked()||e.defaultPrevented)return;
    lock();
    cancel();
    if(!turn&&!lift&&!panX&&!panY)return;
    turn=lift=panX=panY=0;
    draw();
    refresh();
  },{capture:true});
  function activateTap(){
    const {head,touch,drawing,quick,second,x,y}=tap;
    tap=null;
    if(!touch||!drawing||!quick)return activate(head);
    if(second){
      poster.toggleAttribute('data-touch-orbit');
      return;
    }
    // Only taps in the drawing wait for a possible second contact. The
    // play bar, caption, keyboard and mouse keep immediate activation.
    const timer=setTimeout(()=>{
      pending=null;
      if(!blocked())activate(head);
    },doubleTapMs);
    pending={x,y,timer};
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
  function destroy(){
    cancelTap();
    lock();
    delete poster.dataset.rotating;
  }
  return {draw,active,busy,release:cancel,destroy};
}
