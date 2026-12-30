import {gripFrame,inset} from './hands.js';
import {T,v,arc,ease} from './kit.js';
import {right,up,near,faceRotation,point,sy,sx} from './space.js';
const X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1);
const sideGrip=gripFrame(X,Z),topGrip=gripFrame(Y,Z);
const keyPress=gripFrame(v(.82,1,-.38),v(.2,.3,1));
const tabThickness={'06':1.5,'10':1.5,'16':2};

function typing(robot,prop,ms){
  const [left,rightKey]=prop.typing(ms);
  const reach=ease(ms,0,485)-ease(ms,2110,2400);
  for(const [target,second,rest] of [[left,true,point(378,305,118)],[rightKey,false,point(277,276,96)]]){
    const contact=rest.lerp(target.p,reach);
    contact.y+=9*(1-target.press)+24*Math.sin(Math.PI*reach);
    const wrist=robot.hand.userData.rest.clone().slerp(keyPress,reach);
    robot.grip(contact,wrist,2,reach,target.press,second,0,0,ease(reach,.22,.93));
  }
}
const pitch={13:0,'01':.022,'02':.062,'05':.034,10:.015,'09':.023,'08':.019,11:.065,17:.02,15:.066,'03':.042,12:.028,'04':.022,14:.03,16:.046,'06':.04,'07':.015};
const mix=(a,b,t)=>a+(b-a)*t;
const rad=Math.PI/180;
function wrist(angle,depth,roll){
  return faceRotation.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(roll,-depth,-angle*rad,'ZYX')));
}
// The hand is solved from the transformed business end of the implement.
// The head, elbow and object have independent pivots on the same timeline.
export function animateAction(model,robot,ms,pose,blink){
  const {id,prop,tool,effect}=model;
  const join=ease(ms,0,350)*(pose?.engagement??1);
  const phase=id==='09'?ms*2400/3320:ms;
  const reach=ease(phase,220,900)-(id==='17'?0:ease(phase,1670,2380));
  const s=id==='17'?ease(ms,918,2020):id==='12'?ease(ms,1020,1300):ease(ms,900,1610);
  prop.update(ms,s);

  const contact=prop.root.localToWorld(prop.target(s));
  const focus=Math.max(-.075,Math.min(.075,(215-sy(contact))*.00085));
  const nod=pitch[id]*ease(ms,0,520)+focus*reach-.055*arc(ms,0,490)-.014*arc(ms,1630,2210);
  // Keep the focus on the tool while both hands are occupied.
  const {x=0,y=0,eyesX=0,eyesY=0,tracking=0,idle=0}=pose||{};
  const faceAction=id==='04';
  const attention=ease(phase,0,370)-ease(phase,2160,2400);
  const freedom=1-attention*(faceAction||tool.paired||id==='03'?1:.89);
  const yaw=.195-reach*.117*join+freedom*(tracking*.455+(x>0?.62:.75)*x+.018*idle);
  const tilt=-.036+nod*join+freedom*((y<0?.135:.175)*y-.052*tracking+.010*idle);
  robot.stance(phase*(pose?.release??1),reach*join,idle,tilt,join);
  robot.gaze(yaw,tilt,blink,eyesX*(1-.68*reach),eyesY*(1-.68*reach));
  if(prop.typing){typing(robot,prop,ms);return;}
  if(prop.screen){
    // Touch the observed discrepancy on the floating warehouse overview.
    const facing=prop.screen();
    const press=arc(ms,1080,1400);
    const target=contact.clone().addScaledVector(Z.clone().applyQuaternion(facing),14*(1-press));
    const finger=gripFrame(v(.88,-.6,1),v(0,1,0));
    const hand=robot.hand.userData.rest.clone().slerp(facing.multiply(finger),reach);
    const p=point(282,275,96).lerp(target,reach);
    p.addScaledVector(near,23*Math.sin(Math.PI*reach));
    robot.grip(p,hand,1,reach,press,false,1-reach,.32*reach,ease(reach,.16,.89));
    return;
  }
  if(tool.paired){
    tool.paired(ms,robot,join);
    effect.update(ms,s);
    return;
  }
  const angle=tool.tilt(s);
  let depth=.43,roll=.21;
  if(id==='01'){contact.addScaledVector(near,31);depth=.06;roll=.05;}
  if(id==='11'){
    contact.addScaledVector(near,21).addScaledVector(right,24);
    contact.addScaledVector(right,Math.min(0,239-sx(contact)));
  }
  if(id==='04')contact.copy(robot.head.localToWorld(v(2,106,106))).addScaledVector(near,18);
  if(id==='14')depth=.48;
  if(id==='03')depth=1.04;

  const working=wrist(angle,depth,roll);
  if(id==='17')prop.root.getWorldQuaternion(working);
  if(id==='13')prop.aim(s,contact,working);
  const scaleOfProp=prop.root.getWorldScale(v()).x;
  let gap=0;
  if(id==='07'){
    // Both jaws straddle the moving edge, and the second hand braces
    // the other side of the board until the flap has settled.
    prop.flap.getWorldQuaternion(working);
    contact.addScaledVector(Y.clone().applyQuaternion(working),-3);
    working.multiply(topGrip);
    gap=8.5*scaleOfProp;
    const brace=prop.root.localToWorld(v(104,57,0));
    const holding=ease(ms,90,780)-ease(ms,1850,2390);
    const anchor=point(391,291,122).lerp(brace,holding).addScaledVector(near,32*Math.sin(Math.PI*holding));
    const orientation=robot.otherHand.userData.rest.clone().slerp(prop.root.quaternion.clone().multiply(sideGrip),holding);
    robot.grip(anchor,orientation,6*scaleOfProp,holding,arc(ms,1040,1230),true,1-holding);
  }
  if(prop.grip){
    working.copy(prop.grip()).multiply(sideGrip);
    gap=tabThickness[id]*scaleOfProp;
  }
  if(id==='15')working.copy(keyPress);
  if(id==='12'){
    const normal=Z.clone().applyQuaternion(prop.root.quaternion);
    working.setFromUnitVectors(X,normal);
    contact.addScaledVector(normal,1.5);
  }
  const bulky=['01','04','07','11','12','17'].includes(id);
  const restX=({'11':270,'04':254,'17':278,'07':281,'12':277,'01':282,'13':286}[id]??288);
  const grip=point(restX,260,id==='03'?193:bulky?111:93),destination=contact.clone().add(v(tool.length,0,0).applyQuaternion(working));
  grip.lerp(destination,reach);
  // A soft lift clears the front of the panel on the way out and back.
  const clearance=Math.sin(Math.PI*reach);
  grip.addScaledVector(up,11*clearance).addScaledVector(near,(faceAction?47:18)*clearance);
  if(!faceAction)grip.addScaledVector(right,(id==='10'?-38:-26)*clearance);
  if(id==='17'){
    grip.y+=60*clearance;
    grip.addScaledVector(X.clone().applyQuaternion(working),-17*clearance);
  }
  const toolPose=tool.radius?wrist(tool.rest+7*arc(ms,55,520),.32,.19):robot.hand.userData.rest.clone();
  toolPose.slerp(working,reach);
  const scale=mix(tool.scale??.85,1,reach);
  tool.root.position.copy(grip);tool.root.quaternion.copy(toolPose);
  tool.root.scale.setScalar(scale);
  tool.update(ms,s,reach,scaleOfProp);
  // The pivot of a tool is not necessarily on its handle. Carry its
  // individual grip point through the same rotation, scale and translation.
  const palm=tool.root.localToWorld(tool.handle.clone());
  const press=id==='07'?arc(ms,945,1275):arc(ms,765,1120)+.7*arc(ms,1470,1800);
  const lifted=faceAction?reach:id==='07'?.59*reach:id==='17'?.57*s:0;
  if(id==='17')toolPose.multiply(new T.Quaternion().setFromAxisAngle(Y,-Math.PI/2));
  if(id==='04')toolPose.multiply(new T.Quaternion().setFromAxisAngle(X,Math.PI/2));
  if(id==='15')palm.addScaledVector(Y,16*(1-reach));
  const open=tool.radius?0:1-ease(reach,.72,1);
  const radius=tool.radius?tool.radius*scale:mix(3,gap,reach);
  robot.grip(palm,toolPose,radius,reach,press,false,open,lifted,id==='15'?ease(reach,.3,.85):0);
  if(tool.radius && join<1){
    // Materialise the implement between the moving fingers. Preserve the
    // offset of its handle from the wrist while it scales into view.
    const hand=robot.hand;
    const delta=hand.getWorldQuaternion(new T.Quaternion()).multiply(toolPose.clone().invert());
    tool.root.quaternion.premultiply(delta);
    tool.root.scale.multiplyScalar(Math.max(.001,join));
    tool.root.position.copy(hand.localToWorld(v(-inset,0,0))).sub(
      tool.handle.clone().multiply(tool.root.scale).applyQuaternion(tool.root.quaternion));
  }
  const tip=tool.root.localToWorld(v(-tool.length,0,0));
  effect.update(ms,s,tip);
}
