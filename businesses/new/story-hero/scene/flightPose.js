import {T,v,arc,ease} from './kit.js';
import {right,up,near,point,faceRotation} from './space.js';

const leftWrist=point(288,260,93),rightWrist=v(68,88,51);
const turn=new T.Euler(0,0,0,'YXZ'),spin=new T.Quaternion();
const down=v(0,-1,0),rollAxis=v(0,0,1);
export const stride=right.clone().multiplyScalar(38).addScaledVector(v(1,0,1).normalize(),48.5);

// The foreground camera supplies the common ground displacement. Subtract
// it on the stance foot and advance each free sole along its own short arc.
// The two hidden struts telescope just like the sleeves do between grips.
function step(rig,side,t,walk,rise){
    const lead=side>0;
    const start=lead?0:.18,phase=(t-start)/.18;
    const foot=ease(phase,.07,.93),lift=arc(phase,0,1);
    const stem=lead?'R':'L';
    const hip=rig.bones['Hip.'+stem],knee=rig.bones['Knee.'+stem],ankle=rig.bones['Ankle.'+stem];
    const end=stride.clone().multiplyScalar(foot-walk).sub(rig.base.position);
    end.y+=-21.25+lift*(lead?19:17);
    const shin=end.clone().multiplyScalar(11/21.25);
    shin.x+=8*lift+4*rise;
    knee.position.y=-shin.length();
    hip.quaternion.setFromUnitVectors(down,shin.normalize());
    const toe=spin.setFromAxisAngle(rollAxis,.23*lift*Math.cos(phase*Math.PI));
    const leg=end.addScaledVector(shin,knee.position.y);
    ankle.position.y=-leg.length();
    knee.quaternion.copy(hip.quaternion).invert().multiply(new T.Quaternion().setFromUnitVectors(down,leg.normalize()));
    ankle.quaternion.copy(knee.quaternion).invert().multiply(hip.quaternion.clone().invert()).multiply(toe);
}

// Time is reversible. Both directions use the same two-foot support,
// anticipation, asymmetric jump and follow-through into the chat portrait.
export function flightPose(rig,t,blink=1,lookX=0,lookY=0){
    const walk=ease(t,0,.36),first=arc(t,0,.18),second=arc(t,.18,.36);
    const gait=first-second,footfall=arc(t,.12,.24)+arc(t,.30,.39);
    const load=arc(t,.355,.45),air=arc(t,.45,.91),land=arc(t,.90,1);
    const sweep=arc(t,.465,.895),lag=arc(t,.53,.90);
    const face=ease(t,0,.30),track=ease(t,.79,1);
    const yaw=.195+.395*face+.41*arc(t,0,.49)-.10*air+.455*track*lookX;
    const tilt=-.036+.068*footfall+.126*load-.245*ease(t,.43,.83)-.114*air+.07*land+.175*track*lookY;
    rig.stance(0,0,0,tilt);
    rig.gaze(yaw,tilt,blink*(1-.45*load-.56*land),.32*gait+.36*air+lookX*track,.18*lag+lookY*track);

    // Rock onto the supporting foot, then sink with both feet planted.
    if(t<.45){
        rig.base.position.copy(right).multiplyScalar(-7*gait);
        rig.base.position.y=-4.5*footfall-13*load;
        for(const side of [-1,1])step(rig,side,t,walk,load);
    }else{
        rig.bones.Chest.position.y+=4*air-6*land;
        rig.base.quaternion.setFromAxisAngle(near,.16*air-.22*lag);
        for(const side of [-1,1]){
            const stem=side===-1?'L':'R';
            rig.bones['Hip.'+stem].quaternion.setFromAxisAngle(near,.91*side*air+.31*lag);
            rig.bones['Knee.'+stem].quaternion.setFromAxisAngle(right,-(.58+.27*side)*sweep);
            rig.bones['Ankle.'+stem].quaternion.setFromAxisAngle(near,-.48*side*air-.18*lag);
        }
    }

    // The wrists counter-swing during the strides, trail the push-off,
    // open while airborne, then fold in beside the body.
    const tuck=ease(t,.68,.91);
    const left=leftWrist.clone().addScaledVector(right,20*gait+9*load-34*sweep+32*tuck)
        .addScaledVector(up,-14*gait-12*load+30*lag-11*land-25*tuck).addScaledVector(near,17*sweep+12*gait);
    const other=rightWrist.clone().addScaledVector(right,-15*gait+80*air+20*tuck)
        .addScaledVector(up,15*gait-13*load+41*sweep-10*land-18*tuck).addScaledVector(near,20*sweep-10*gait+20*first);
    rig.reach(left,0,sweep,.5*(load+land));
    rig.support(other,air,.5*(load+land));
    rig.hand.quaternion.multiply(spin.setFromAxisAngle(rollAxis,.34*gait-.4*sweep+.36*tuck));
    rig.otherHand.quaternion.copy(faceRotation).multiply(spin.setFromEuler(
        turn.set(.44,-.26,.53-.31*gait+2.5*air+1.9*tuck)));
}
