// Hero props, in model units. All appliances have +Y up, the floor at zero,
// and a stable local contact point so a tool can touch the moving assembly.
import {printFont} from './lettering.js';
import {warehouse} from './warehouse.js';
import {workshopPlan} from './workshopPlan.js';
import { T, group, box, roundBox, cyl, rod, ball, poly, decal, ease, arc } from './kit.js';

const line='#29476C', blue='#254E83', pale='#EAF3FF', bright='#FF9837', ivory='#FAFCFF';
const V=(x,y,z)=>new T.Vector3(x,y,z);
const mid=Math.PI/2;
// The old printed gradients follow their surfaces in model space.
function wash(mesh,light,shade,face='z') {
    const {position:p,normal:n}=mesh.geometry.attributes;
    const a=mesh.geometry.attributes.color ?? new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3);
    const hi=new T.Color(light),lo=new T.Color(shade),c=new T.Color();
    mesh.geometry.computeBoundingBox();
    const b=mesh.geometry.boundingBox;
    for(let i=0;i<p.count;i++){
        if((face==='z'&&n.getZ(i)<.99)||(face==='y'&&n.getY(i)<.99)||(face==='rim'&&Math.abs(n.getY(i))>.93))continue;
        const t=(p.getX(i)-b.min.x)/(b.max.x-b.min.x);
        const u=face==='y'?(p.getZ(i)-b.min.z)/(b.max.z-b.min.z):(b.max.y-p.getY(i))/(b.max.y-b.min.y);
        c.lerpColors(hi,lo,t*.3+u*.7);
        a.setXYZ(i,c.r,c.g,c.b);
    }
    mesh.geometry.setAttribute('color',a);
    mesh.material.vertexColors=true;
    mesh.material.color.set('#FFFFFF');
    return mesh;
}
const steel=['#7DA7D4','#456B99','#B7D2EE'];
const cobalt=['#254E83','#7099CD','#A9C6EA'];
const sheet=(root,x,y,z,w,h,d,r,color,outline=false)=>roundBox(root,x,y,z,w,h,d,r,color,outline);
const disc=(root,x,y,z,r,h,c,edge=false,n=32)=>{
    const part=cyl(root,x,y,z,r,r,h,c,edge,n);
    part.rotation.x=mid;
    return part;
};
const string=(parent,x,y,z,w,h,title,sz,tone,center=false)=>{
    return decal(parent,x,y,z,w,h,(ctx,W,H)=>{
        ctx.fillStyle=tone;
        ctx.font=printFont(sz);
        ctx.textAlign=center?'center':'left';
        ctx.textBaseline='middle';
        ctx.fillText(title,center?W/2:1,H*.51,W-2);
    });
};
function node(angle) {
    const obj=new T.Group();
    obj.rotation.y=angle;
    return obj;
}

// The speaker, volume control and display sit on the same handset chassis.
function phone() {
    const root=node(1.295);
    const H=258, W=153, body=group(root);
    wash(roundBox(body,0,H/2,0,W,H,17,21,['#254E83','#7BA3D4','#9FC4EA'],line),'#4979BB','#17386C');
    sheet(body,0,H/2,9,W-16,H-16,1.3,15,ivory,line);
    sheet(body,0,H-18,10,49,9,1,4.4,line);
    disc(body,37,H-18,10,2.4,.8,'#90B0D5');
    const key=sheet(body,-77,H-74,-1,6,26,2,2,'#345582');
    key.rotation.y=-mid;

    disc(body,0,186,10.3,31.5,1.2,'#53C4B3',line,48);
    decal(body,0,186,11.1,47,47,(ctx,w,h)=>{
        ctx.save();
        ctx.scale(w/42,h/42);
        ctx.fillStyle='#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(4,8);ctx.quadraticCurveTo(4,3,11,3);
        ctx.lineTo(17,12);ctx.lineTo(13,17);
        ctx.quadraticCurveTo(15,24,23,26);
        ctx.lineTo(28,22);ctx.lineTo(37,28);
        ctx.quadraticCurveTo(37,36,31,36);ctx.quadraticCurveTo(11,35,4,8);
        ctx.fill();ctx.restore();
    });
    const levels=[8,17,31,12,39,19,9,27,16,8];
    const waves=levels.map((_,i)=>
        sheet(body,(i-4.5)*10.8,120,10.2,5,32,.8,2.48,i>5?bright:blue));
    sheet(body,0,56,10.2,59,32,.8,15.95,'#F16B4F');
    decal(body,0,56,10.7,36,18,(ctx,w,h)=>{
        ctx.strokeStyle='#FFFFFF';ctx.lineWidth=5.8;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(5,11.5);ctx.quadraticCurveTo(w/2,0,w-5,11.5);ctx.stroke();
    });
    sheet(body,0,19,10.2,37,3,.8,1.49,'#6E8FB6');
    // The chassis pivots on the lower corners. Keep the speaker and all
    // display details attached, even as the handset rocks back and forth.
    return {root,body,target:()=>root.worldToLocal(body.localToWorld(V(76,186,10))),update(ms){
        const buzz=(a,b)=>ease(ms,a,a+95)-ease(ms,b-115,b);
        const live=buzz(135,2180), envelope=buzz(205,770)+buzz(870,1470)+.78*buzz(1590,2120);
        const phase=ms*2*Math.PI/172;
        const tilt=envelope*(.032*Math.sin(phase)+.006*Math.sin(phase*2));
        body.rotation.z=tilt;
        body.position.set(-1.85*envelope*Math.sin(phase+.3),Math.abs(Math.sin(tilt))*(W/2-21),0);
        waves.forEach((bar,i)=>{
            // Individual amplitude and phase keep the speech legible.
            const p=(ms-75*i)*.015;
            const speaking=.5+.3*Math.sin(p)+.2*Math.sin(.63*p+i*3.1);
            const level=7+(36+15*envelope)*speaking;
            bar.scale.y=((1-live)*levels[i]*1.12+live*level)/32;
        });
    }};
}

function laptop(locale) {
    const root=node(1.34);
    box(root,0,6,0,203,12,130,['#6591C9','#91B4E2','#D9EAFF'],line);
    const deck=group(root,0,12,0);
    deck.rotation.x=-mid;
    sheet(deck,0,16,.5,181,64,1,5,'#9BBCDE');
    const keys=[];
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
        keys.push(sheet(deck,(i-3.5)*21.6,36-j*19.7,2.4,17.4,14.4,2.6,2.1,['#496E9F','#3C5C88','#3C5C88']));
    }
    sheet(deck,0,-38,.48,66,29,.9,3,'#BACFE9','#648CC4');
    sheet(root,-72,6,65.4,22,2.8,1,1.3,'#416394');
    cyl(root,0,13,-59,6,6,171,'#7D9EC7',line).rotation.z=mid;
    const screen=group(root,0,12,-59);
    screen.rotation.x=-.14;
    screen.userData.finish='smooth';
    wash(roundBox(screen,0,80,0,203,160,11,8,cobalt,line),'#4979BB','#17386C');
    sheet(screen,0,79,6,184,140,1.3,4,ivory);
    disc(screen,0,154.6,6,2.1,1,pale);
    sheet(screen,0,132,7,183,33,.6,3,'#254E83');
    string(screen,0,132,7.6,158,29,locale==='en'?'Press release':'Tisková zpráva',20,'#FFFFFF',true);
    const cursor=sheet(screen,0,0,7.4,2.4,22,.55,1,bright);
    // Each line is a fixed texture on the LCD. Expose one measured character
    // per keystroke, keeping the caret on the baseline at every view angle.
    const copy=locale==='en'?['Sales in Brno','rise by 17%']:['Tržby v Brně','rostou o 17 %'];
    const lines=copy.map((text,row)=>{
        const y=96-27*row, widths=[];
        const ink=decal(screen,0,y,7.2,158,30,(ctx,w,h)=>{
            ctx.fillStyle='#153868';ctx.font=printFont(25);ctx.textBaseline='middle';
            ctx.fillText(text,1,h*.5,w-3);
            const fit=Math.min(1,(w-3)/ctx.measureText(text).width);
            for(let i=0;i<=text.length;i++)widths.push(2+fit*ctx.measureText(text.slice(0,i)).width);
        });
        return (count,active)=>{
            const x=widths[Math.max(0,Math.min(text.length,count))];
            const {position,uv}=ink.geometry.attributes;
            for(const i of [1,3]){position.setX(i,x-79);uv.setX(i,x/158);}
            position.needsUpdate=uv.needsUpdate=true;
            ink.visible=count>0;
            if(active)cursor.position.set(x-77,y,7.4);
        };
    });
    for(const [i,w] of [74,66,44].entries())sheet(screen,-78+w/2,43-i*9,7,w,4,.5,2,'#AEC6E3');
    const bars=[9,14,22,32].map((h,i)=>{
        const g=group(screen,18+17*i,21,7);
        sheet(g,0,h/2,0,12,h,.6,1.8,i===3?'#FFA648':'#A5C5EE');
        return g;
    });
    // The clock drives the keycaps, wrist targets and text together.
    const pattern=[7,16,5,19,8,15,4,18,8,16,7,21,5,16,8,18,7,15,10,19,5,16,7,18,4];
    const sequence=Array.from(copy.join(''),(_,i)=>({
        key:keys[pattern[i%pattern.length]],time:535+i*60+(i>=copy[0].length?106:0),
    }));
    // The left keys are closer to the viewer. Reaching them with the
    // support hand keeps the two sleeves parallel in the default view.
    const tracks=[0,1].map(side=>sequence.filter((_,i)=>i%2===side));
    const pressing=(ms,time)=>arc(ms,time-54,time+54);
    function typing(ms){
        return tracks.map(strokes=>{
            const next=strokes.find(s=>s.time>=ms)??strokes.at(-1);
            const prev=strokes.findLast(s=>s.time<ms)??strokes[0];
            const t=prev===next?0:ease(ms,prev.time+21,next.time-21);
            const press=Math.max(pressing(ms,prev.time),pressing(ms,next.time));
            const p=V(0,0,0).lerpVectors(prev.key.position,next.key.position,t);
            p.z=3.7-1.6*press;
            return {p:deck.localToWorld(p),press};
        });
    }
    return {root,typing,target:()=>V(0,16,-14),update(ms){
        for(const key of keys)key.position.z=2.4;
        let count=0;
        for(const {key,time} of sequence){
            key.position.z=Math.min(key.position.z,2.4-1.6*pressing(ms,time));
            if(ms>=time)count++;
        }
        lines[0](count,count<=copy[0].length);
        lines[1](count-copy[0].length,count>copy[0].length);
        cursor.visible=ms>380&&ms<2170;
        bars.forEach((g,i)=>g.scale.y=.25+.75*ease(ms,1020+170*i,1420+170*i));
    }};
}

function catalog(locale) {
    const root=node(1.29);
    roundBox(root,0,119,-12.2,181,238,4,6,['#BA5933','#99452A','#C87241'],line);
    // Two separate stacks of pages leave a slot for the sliding PDF.
    for(const z of [-6.6,6.6])sheet(root,0,119,z,172,230,7.2,3,['#E3EFFC','#D0DCF0','#F0F6FF']);
    box(root,-83,119,0,14,235,24,['#BA5933','#99452A','#BA5933'],false);
    wash(roundBox(root,0,119,12.5,181,238,4,6,['#F36D4E','#B84736','#FF9363'],line),'#FF9363','#EE5341');
    sheet(root,-76.5,119,14.8,27,237,1,4,'#DD5941');
    box(root,-64,119,15.36,2,235,.35,'#C84533',false);
    string(root,15,190,15.25,122,42,locale==='en'?'Catalogue':'Katalog',30,'#FFFFFF');
    string(root,10,160,15.25,112,30,'2027',21,'#FFFFFF');
    sheet(root,7,83,15.5,109,91,2,7,'#FFF1E3','#B84736');
    const download=group(root,7,83,17.35);
    const red='#C84533';
    poly(download,[[-4,27],[4,27],[4,-1],[17,12],[23,6],[0,-17],[-23,6],[-17,12],[-4,-1]],0,1.4,red,false);
    poly(root,[[-25,69],[-17,69],[-17,58],[31,58],[31,69],[39,69],[39,50],[-25,50]],17.3,1.4,red,false);
    sheet(root,7,21,15,109,3.3,1,1.6,'#FFC89A');
    download.userData.finish='smooth';

    const file=group(root);
    poly(file,[[-55,-71],[55,-71],[55,47],[31,71],[-55,71]],0,2.4,['#FFFFFF','#B3C9E3','#E7F0FD'],line);
    poly(file,[[31,71],[31,47],[55,47]],1.53,.6,['#B9D2F2','#88AACE','#DDE9FA'],line);
    sheet(file,10,13,1.63,71,35,.76,4,'#EF5B48').userData.finish='smooth';
    string(file,10,13,2.12,59,32,'PDF',24,'#FFFFFF',true);
    for(const [i,w] of [51,66,34].entries())sheet(file,-24+w/2,-19-12*i,1.5,w,4,.5,2,'#9EBADA');
    // Keep the trailing edge inside the binding after the grip opens.
    sheet(file,58,-32,0,16,30,3,4,blue,line);
    return {root,
        target:()=>root.worldToLocal(file.localToWorld(V(65,-32,0))),
        grip:()=>file.getWorldQuaternion(new T.Quaternion()),
        update(ms){
            const pull=ease(ms,924,1590);
            file.position.set(48+81*pull,103+7*arc(ms,955,1665),0);
            download.position.y=83-7*arc(ms,950,1380)+2*arc(ms,1350,1600);
        }
    };
}

function clapperboard() {
    const root=node(1.27);
    wash(roundBox(root,0,78,0,214,156,12,9,['#23477B','#254E83','#7099CD'],line),'#4979BB','#17386C');
    roundBox(root,0,142,0,215.2,40,15,3,pale,line);
    // Rotate around the visible rivet. With the flap shut, the inked
    // bottom edge rests squarely on top of the stationary strip.
    const flap=group(root,-102,177,0);
    const bottom=-13.9, top=bottom+42;
    roundBox(flap,102,bottom+21,0,219,42,15,5,[bright,'#E78B2A','#FFBB69'],line);
    sheet(flap,102,bottom+21,7.85,212,35,1.3,2,'#F6FAFF',line);
    for(let i=0;i<5;i++){
        const x=-103+41*i;
        poly(root,[[x,160],[x+19,160],[x+39,124],[x+20,124]],7.8,.5,line,false);
        const s=x+102;
        poly(flap,[[s,bottom+5],[s+19,bottom+5],[s+39,bottom+37],[s+20,bottom+37]],8.8,.5,line,false);
    }
    poly(root,[[-110,128],[-110,191],[-91,191],[-60,133],[-65,128]],11,4,'#7C9FCD',line);
    [[-102,177],[-101,141],[-76,141]].forEach(([x,y])=>disc(root,x,y,14,4.5,2,pale,line));
    const label=group(root,0,81,7.2);
    sheet(label,0,0,0,185,54,2.3,7,'#ECF4FF',line);
    string(label,0,0,1.35,170,41,'Podcast',29,blue,true);
    string(root,0,27,6.4,190,28,'EP42_FINAL_final_v7(2).wav',16,'#E0EDFF',true);
    return {root,flap,
        target:()=>root.worldToLocal(flap.localToWorld(V(190,top+.5,0))),
        update(ms){
            const down=ease(ms,955,1110);
            const reopen=ease(ms,1730,2170);
            const rebound=2.1*arc(ms,1110,1240);
            flap.rotation.z=(21*(1-down*down+reopen)+rebound)*Math.PI/180;
        }
    };
}

function warehouseOverview(locale) {
    const root=node(0);
    const tireColor=['#354D6C','#233751','#354D6C'];
    const gold=['#FFB452','#DF8D38','#FFD48F'];
    const support=['#547DAE','#355781','#A7C6EB'];
    const seat=['#42658E','#315176','#789DC7'];
    const forks=['#7899BD','#52759F','#C0D4EB'];
    for(const z of [-32,32]){
        const sign=Math.sign(z);
        for(const [x,r] of [[-102,23],[-5,27]]) {
            disc(root,x,r,z,r,14,tireColor,false,40);
            disc(root,x,r,z+sign*7.7,r*.58,2,'#B7CCE8',false);
            disc(root,x,r,z+sign*9,r*.19,2,blue);
        }
    }
    // Main counterweight, orange tail cap and chassis.
    wash(box(root,-54,50,0,144,54,60,gold,line),'#FFD187','#FFA341');
    box(root,-110,66,0,36,17,64,['#ECB258','#DA8D3A','#FFE1A8'],false);
    // Counterweight and operator cabin. All four pillars carry the roof.
    box(root,-49,128,-29,83,98,3,'#C6DEF6',false);
    for (const z of [-29,29]) for(const x of [-89,-8])
        box(root,x,128,z,9,102,9,z<0?support:steel,z<0?false:'#587DA5');
    box(root,-49,184,0,104,12,74,['#E59B43','#BE7837','#FFD286'],line);
    roundBox(root,-56,83,0,43,12,31,3,seat,false);
    roundBox(root,-73,105,0,10,35,31,3,seat,false).rotation.z=.085;
    box(root,-20,89,0,17,24,34,['#6C91BC','#456B99','#BCD5F0'],false);
    rod(root,[-21,100,0],[-27,115,0],2.7,line);
    cyl(root,-27,115,0,10,10,4,blue,false).rotation.z=.49;
    for(const z of [-29,29])box(root,24,103,z,11,174,9,['#779FCA','#456B99','#B7D2EE'],'#456B99');
    const carriage=group(root,0,0,0);
    for(const y of [23,55])
        box(carriage,34,y,0,8,9,70,['#7097C5','#426893','#BCD1E9'],false);
    for(const z of [-28,28]){
        // One bent steel tine, without a doubled seam at the heel.
        poly(carriage,[[36,14],[126,14],[126,19],[109,22],[42,22],[42,59],[36,59]],z,12,forks,'#42668D');
    }
    return warehouse({root,carriage},locale);
}

// All four legs share one tabletop, and the tape follows its long front edge.
function workbench() {
    const root=node(mid);
    const w=204, d=134, h=117, t=20;
    for(const x of [-76,76])for(const z of [-48,48])
        box(root,x,h/2,z,16,h,16,['#345D8D','#7599C2','#A9C6EA'],line);
    wash(box(root,0,h+t/2,0,w,t,d,['#C78136','#DF9A45','#FBD392'],line),'#FFE2AA','#F6BE70','y').userData.finish='wood';
    workshopPlan(root,h+t);

    return {root,target:(u=0)=>V(-w/2+20+(w-20)*u,h+t+1.8,d/2-13),update(){}};
}

// The light volume shares its opening with the actual lamp shade, not the camera.
// It fades out towards the desk and is omitted when fitting the solid silhouette.
// The shade's circular aperture and taper define the actual beam in 3D.
// A glancing ray fades out before it reaches the floor. Every other ray
// lands at the analytical intersection with y=0 in lamp coordinates.
function lampLight(root, shade, r, slope=(69-34)/94) {
    const n=64, vertices=[], colors=[], idx=[];
    const color=new T.Color('#FFCB55');
    const vertex=(p,alpha)=>{
        vertices.push(p.x,p.y,p.z);
        colors.push(color.r,color.g,color.b,alpha);
    };
    const strip=(a,b)=>{
        for(let i=0;i<n;i++){
            const j=(i+1)%n;
            idx.push(a+i,b+i,a+j,a+j,b+i,b+j);
        }
    };
    const axis=V(0,-1,0).applyQuaternion(shade.quaternion);
    const origin=shade.position.clone().addScaledVector(axis,3.8);
    const distance=(origin.y-.25)/-axis.y;
    const reach=distance*1.33;
    const hit=origin.clone().addScaledVector(axis,distance);
    const rays=[];
    for(let i=0;i<n;i++) {
        const a=i*Math.PI*2/n;
        const radial=V(Math.cos(a),0,Math.sin(a)).applyQuaternion(shade.quaternion);
        const rim=origin.clone().addScaledVector(radial,r);
        const dir=axis.clone().addScaledVector(radial,slope);
        const len=(rim.y-.25)/-dir.y;
        const end=rim.clone().addScaledVector(dir,len);
        // Keep only the luminous part of the footprint at a grazing angle.
        const edge=end.clone().sub(hit);
        const k=Math.max(0,(len-distance)/(reach-distance));
        const falloff=1/Math.sqrt(1+k*k);
        rays.push({rim,dir,len,edge:edge.multiplyScalar(falloff)});
    }
    // A soft volume from the lip to the floor. Alpha is shared by the two
    // walls of the translucent cone.
    for(let j=0;j<=8;j++){
        const s=j/8;
        for(const {rim,dir,len} of rays){
            const d=s*Math.min(len,reach);
            vertex(rim.clone().addScaledVector(dir,d),.25*(1-s*s)*(1-ease(d,0,reach)));
        }
        if(j)strip((j-1)*n,j*n);
    }
    // The soft pool is concentric with the optical axis, with no arbitrary
    // world-space offset, and stays attached to the floor when rotated.
    const start=vertices.length/3;
    for(let j=0;j<=10;j++){
        const s=j/10;
        for(const {edge} of rays)vertex(hit.clone().addScaledVector(edge,s),.235*(1-ease(s,0,1)));
        if(j)strip(start+(j-1)*n,start+j*n);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    geo.setIndex(idx);
    const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,vertexColors:true});
    const beam=new T.Mesh(geo,mat);
    beam.userData.ignoreBounds=true;
    root.add(beam);
    return beam;
}

function lamp() {
    const root=node(1.055);
    cyl(root,23,7,0,69,69,14,[blue,blue,'#B2D0F1'],line,56);
    cyl(root,23,14.55,0,65,65,1.1,'#BBD7F8',false,56);
    const button=group(root,56,18,28);
    cyl(root,56,15.7,28,14,14,1.8,blue,false);
    const switchCap=cyl(button,0,0,0,11.5,11.5,5,pale,line);
    switchCap.userData.finish='smooth';
    rod(button,[0,2.75,0],[0,2.75,-6],1.25,'#DC812D');
    const shade=group(root,-32,140,-60);
    const axis=V(.676,.565,-.474).normalize();
    const length=94, radius=69;
    shade.quaternion.setFromUnitVectors(V(0,1,0),axis);
    const base=V(8,27,0), elbow=V(82,134,-13);
    const cap=axis.clone().multiplyScalar(length+9).add(shade.position);
    for(const [a,b] of [[base,elbow],[elbow,cap]]){
        const center=a.clone().lerp(b,.5);
        const arm=box(root,center.x,center.y,center.z,16,a.distanceTo(b),15,['#90AFD7','#638BB5','#D8E9FC'],line);
        arm.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());
    }
    for(const [p,r] of [[base,14],[elbow,18]]){
        disc(root,p.x,p.y,p.z,r,24,blue,line);
        disc(root,p.x,p.y,p.z+13,r*.56,3,'#B2D0F1',line);
        disc(root,p.x,p.y,p.z+15,r*.18,1,line);
    }
    cyl(shade,0,length+11,0,22,22,25,'#E88D32',line,36);
    wash(cyl(shade,0,length/2,0,34,radius,length,['#FFB450','#FFB450','#FFCA81'],line,52),'#FFD187','#FFA341','rim');
    // A hollow back-facing outline keeps the cone's silhouette at every angle.
    const shell=cyl(shade,0,length/2,0,35.6,radius+1.6,length,line,false,52);
    shell.material.side=T.BackSide;
    const stripe=y=>{const r=radius-(radius-34)*y/length;return [r*Math.cos(2.83),y,r*Math.sin(2.83)]};
    rod(shade,stripe(16),stripe(80),2.6,'#FFE2A7');
    cyl(shade,0,-1.7,0,radius,radius,3.4,'#FFEABB',line,52);
    const inside=cyl(shade,0,-3.6,0,radius-6,radius-6,1,'#FFCF70',false,52);
    const bulb=ball(shade,0,-4,0,23,'#FFFBE2');
    bulb.scale.y=.87;
    inside.userData.finish=bulb.userData.finish='smooth';
    const beam=lampLight(root,shade,radius-5,(radius-34)/length);
    return {root,target:()=>V(56,button.position.y+2.6,28),update(ms){
        const on=ease(ms,965,1220);
        button.position.y=18-2.6*arc(ms,908,1320);
        switchCap.material.color.set(pale).lerp(new T.Color('#FFDE91'),on);
        beam.visible=on>.001;
        beam.material.opacity=on;
        const mat=Array.isArray(inside.material)?inside.material:[inside.material];
        for(const m of mat) if(m?.color)m.color.set('#E8B268').lerp(new T.Color('#FFCF70'),on);
    }};
}

const appliances={'02':phone,'05':laptop,'06':catalog,'07':clapperboard,'08':warehouseOverview,'15':lamp,'17':workbench};
export function devices(id,locale='cs') {
    const prop=appliances[id]?.(locale);
    if(prop)prop.root.userData.finish=({'02':'smooth','05':'steel','06':'paper','07':'linen',
        '08':'enamel','15':'enamel','17':'steel'})[id];
    return prop;
}
