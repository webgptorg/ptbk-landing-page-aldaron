import {blade} from './tape.js';
import {pairedTool} from './paired.js';
// The wrist is the local origin. A tool works toward -X and +Z is the
// side facing the viewer. Geometry and moving parts inherit the same wrist.
import { T, group, box, roundBox, cyl, rod, ball, poly, ease } from './kit.js';

const navy = '#17386C', steel = '#5583BC', ice = '#E5F0FF', silver = '#B4D3F6';
const gold = '#FF9A32', warm = '#FFBC54', coral = '#F86740';
const blue = [steel, '#315991', '#A4C7F2'];
const apricot = [warm, '#E27C28', '#FFDB96'];
const midnight = [navy, '#122D55', '#416999'];
const pi = Math.PI;
const v = (p) => new T.Vector3(...p);

function part(parent, geometry, color, x, y, z) {
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
}
function rim(parent, x, y, z, radius, gauge, color, start = 0, sweep = pi*2) {
    const ring = part(parent,new T.TorusGeometry(radius,gauge,6,Math.max(12,Math.ceil(sweep*7)),sweep),color,x,y,z);
    ring.rotation.z = start;
    return ring;
}
function faceDisk(parent,x,y,z,r,h,color,outline=navy) {
    const disc=cyl(parent,x,y,z,r,r,h,color,outline,32);
    disc.rotation.x=pi/2;
    return disc;
}
function barrel(parent,from,to,ra,rb,color,outline=navy) {
    const grip=cyl(parent,(from+to)/2,0,0,ra,rb,to-from,color,outline,24);
    grip.rotation.z=pi/2;
    return grip;
}
function ring(parent,x,y,r,inner,thickness,color,edge) {
    const shape = new T.Shape();
    shape.absarc(0,0,r,0,pi*2,false);
    const hole = new T.Path();
    hole.absarc(0,0,inner,0,pi*2,true);
    shape.holes.push(hole);
    const geo=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:26});
    const body = new T.Mesh(geo,[color,edge].map(c=>new T.MeshBasicMaterial({color:c})));
    body.position.set(x,y,-thickness/2);
    parent.add(body);
    rim(parent,x,y,thickness/2,r,.88,navy);
    rim(parent,x,y,thickness/2,inner,.8,navy);
    return body;
}

function scanner(g) {
    // Chamfered housing, optical window and orange trigger.
    poly(g,[[9,-8],[6,6],[-26,12],[-33,-2]],0,13,blue,navy);
    roundBox(g,-17,-7,0,9,7,9,2,coral,navy);
    poly(g,[[-53,-12],[-24,-14],[-13,-7],[-13,6],[-21,14],[-53,14]],0,22,blue,navy);
    poly(g,[[-51,13.4],[-22,13.4],[-15,7],[-44,7]],11.4,.8,ice,false);
    poly(g,[[-53,13],[-44,6],[-44,-12],[-53,-10]],11.6,1.3,navy,false);
    roundBox(g,-49,0,12.7,3.8,14,1.5,1.8,'#FFAD47',false);
    roundBox(g,-31,-2,11.6,11,3,1.3,1.4,navy,false);
    box(g,-53,0,0,.7,16,16,navy,false);
    box(g,-53.45,0,0,.6,12,10,coral,false);
}

function glass(g) {
    barrel(g,-43,9,6.6,6,blue);
    barrel(g,-45,-36,7.1,7.1,apricot);
    rod(g,[-30,2,6],[-16,2,6],1.2,ice);
    ring(g,-70,0,26.8,21.5,7,steel,navy);
    rim(g,-70,0,3.6,25,.75,silver,.4,2.4);
    // Convex translucent glass leaves the real receipt legible behind the lens.
    const lens=ball(g,-70,0,0,21.65,new T.MeshBasicMaterial({color:'#D6EDFF',transparent:true,opacity:.22,depthWrite:false}));
    lens.scale.z=.18;
    rim(g,-70,0,4.4,18,1.65,'#FFFFFF',1.9,1);
}

function marker(g) {
    poly(g,[[-72,4],[-57,7],[-57,-7],[-72,-4]],0,7,['#D56A21','#AC4E14',gold],navy);
    roundBox(g,-27,0,0,66,18,14,3,['#FFB649','#DC7D20','#FFE3A0'],navy);
    box(g,-27,5.3,7.15,59,5,.65,'#FFE3A0',false);
    roundBox(g,-57.7,0,0,7.8,18.8,15,1.5,[ice,silver,'#FFFFFF'],navy);
    rod(g,[-47,-3,7.1],[-35,-3,7.1],1.1,'#BF661F');
}

function tape(g) {
    roundBox(g,-26,18,-1,38,31,22,10,[gold,'#D46B21','#FFD187'],navy);
    roundBox(g,-21,5,0,46,8,24,2.5,midnight,navy);
    roundBox(g,-30,33,0,15,4,11,2,navy,false);
    faceDisk(g,-28,19,11,10,3,'#FFDB96');
    rod(g,[-32,17,13],[-28,22,13],1.35,navy);
    rod(g,[-28,22,13],[-24,17,13],1.35,navy);
    roundBox(g,-10,10,16,12,10,18,3,blue,false);
    return blade(g);
}

function compass(g) {
    const h=group(g);
    h.rotation.z=pi/2;
    roundBox(h,0,8,0,14,18,10,3,apricot,navy);
    rim(h,0,78,0,7,1.7,navy);
    roundBox(h,0,73,0,10,12,8,2,apricot,navy);
    faceDisk(h,0,44,-2,31.5,12,'#B96931');
    faceDisk(h,0,44,3.5,32,5,warm);
    faceDisk(h,0,44,6,26,1.2,'#FFFDF4');
    for(let i=0;i<8;i++){
        const a=i*pi/4;
        const line=group(h,0,44,0);
        line.rotation.z=a;
        const len=i%2===0?6:3;
        box(line,0,24-len/2,7,1.55,len,.95,navy,false);
    }
    const needle=group(h,0,44,8.3);
    poly(needle,[[0,22],[7,0],[0,-22],[-7,0]],0,1.9,blue,navy);
    poly(needle,[[0,22],[7,0],[-7,0]],1.05,.45,coral,false);
    faceDisk(needle,0,0,1.5,3,2,ice);
    return ms=>{needle.rotation.z=(62-124*ease(ms,550,1210)+86*ease(ms,1130,1620))*pi/180;};
}
function stamp(g) {
    // Turned hardwood handle with a separate steel carrier and rubber pad.
    const profile=[[0,-9],[6,-8],[8,-5],[8.2,0],[7,7],[7,12],[9,16],[11,22],[10,27],[0,29]];
    const knob=part(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),warm,0,0,0);
    knob.rotation.z=pi/2;
    rod(g,[-16,4,8],[-23,4,9],1.4,'#FFF0C3');
    barrel(g,-36,-23,28,28,blue);
    barrel(g,-43,-36,25,25,midnight);
    rim(g,-30,0,0,28.2,1.3,ice).rotation.y=pi/2;
}
function binoculars(g) {
    const h=group(g);
    h.rotation.z=pi/2;
    poly(h,[[-18,52],[17,52],[20,7],[-20,7]],-5,15,blue,navy);
    // Both barrels are tilted away from the face. The lenses sit on their
    // own optical axes, including recessed blue glass and white glints.
    for(const x of [-18,18]){
        const tube=group(h,x,44,2);
        tube.rotation.x=.54;
        faceDisk(tube,0,0,-29,10.5,11,navy);
        cyl(tube,0,0,-11,16,9,29,['#6294D0','#457AB2','#8AB2E4'],navy,28).rotation.x=pi/2;
        faceDisk(tube,0,0,4,17,7,navy);
        faceDisk(tube,0,0,7.7,13.4,1.4,'#B9E4FF',false);
        faceDisk(tube,0,0,8.6,9.3,.9,'#285180',false);
        rim(tube,0,0,9.2,6.8,1.45,'#FFFFFF',1.52,1.3);
    }
    faceDisk(h,0,26,6,6.4,10,warm);
}
function pen(g) {
    poly(g,[[-85,0],[-69,10],[-56,6],[-56,-6],[-69,-10]],0,3.8,apricot,navy);
    rod(g,[-85,0,2],[-69,0,2],.85,navy);
    faceDisk(g,-69,0,2,2,1.2,navy,false);
    barrel(g,-59,9,8,7.5,midnight);
    barrel(g,-60,-53,8.4,8.4,apricot);
    rod(g,[-47,4,7],[-21,4,7],1.2,'#84B5E6');
    rod(g,[-31,-1,8],[-10,-1,8],1.5,gold);
}
// Empty palm for physical controls and the edge of a sheet.
function emptyHand() {}
// Tool, working distance, resting angle, initial/final reach angle and rest scale.
const specs = {
    '01':[glass,70,62,35,40,.67],
    '03':[marker,72,70,15,28,.79],
    '04':[binoculars,51,77,106,114,.9],
    '05':[emptyHand,0,0,0,0,1],
    '06':[emptyHand,0,0,0,0,1],
    '07':[emptyHand,0,0,0,0,1],
    '08':[emptyHand,0,0,0,0,1],
    '10':[emptyHand,0,0,0,0,1],
    '11':[compass,44,69,60,79,.88],
    '12':[stamp,43,70,18,26,.89],
    '13':[scanner,54,63,24,16,.79],
    '14':[pen,85,66,6,14,.92],
    '15':[emptyHand,0,0,0,0,1],
    '16':[emptyHand,0,0,0,0,1],
    '17':[tape,44,25,0,0,.79],
};
// Palm centres in tool space, relative to the grip of each tool.
// Tool-space contact and half thickness at the actual jaws.
const grips={
  '01':[-3,0,0,6.3], '03':[-5,0,0,9], '04':[-10,0,-5,7.5],
  '11':[-5,0,0,7], '12':[-3,0,0,7.8],
  '13':[-2,-1,0,7.15], '14':[-4,0,0,7.65], '17':[-10,10,21,5]
};
export function implement(id,locale='cs') {
    if(id==='02'||id==='09')return pairedTool(id,locale);
    const [build,length,rest,start,end,scale] = specs[id];
    const root=new T.Group();
    root.name=build.name;
    const update=build(root) || (()=>{});
    const [x,y,z,radius]=grips[id]??[0,0,0,0];
    return {root,handle:v([x,y,z]),radius,length,rest,tilt:stroke=>start+(end-start)*stroke,scale,name:build.name,update};
}
