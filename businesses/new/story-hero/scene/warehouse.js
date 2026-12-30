import {printFont} from './lettering.js';
import {T,v,group,box,roundBox,rod,decal,poly,ease,arc} from './kit.js';

const navy='#193D70', rail=['#41699B','#254A7E','#92B4DF'];
const white=['#FFFFFF','#B9CEF0','#F2F7FC'];
const kraft=['#EDAC63','#D78B47','#FFD69A'];
const mint='#30AC9C', orange='#F59231';
const half=Math.PI/2;

// The delivery and the contents of the bays use the same taped cartons.
function carton(parent,x,y,z,w,h,d){
    const parcel=group(parent,x,y,z);
    parcel.userData.finish='paper';
    box(parcel,0,h/2,0,w,h,d,kraft,false);
    box(parcel,0,h+.16,0,w*.17,.45,d,'#EC9345',false);
    box(parcel,0,h*.84,d/2+.18,w*.17,h*.32,.4,'#D77A33',false);
    box(parcel,-w*.22,h*.36,d/2+.2,w*.32,h*.27,.5,'#FFFAED',false);
    return parcel;
}

function shelves(parent){
    const rack=group(parent,0,0,-49);
    for(const x of [-99,-33,33,99])for(const z of [-19,19]){
        box(rack,x,47,z,5,94,5,rail,false);
    }
    for(const y of [6,51,92]){
        box(rack,0,y,0,205,5,42,rail,false);
        box(rack,0,y+1,22,202,3,1.5,'#78A4D3',false);
    }
    for(const [x,y,w,h] of [[-66,8.5,50,33],[0,8.5,47,29],[66,8.5,53,35],
                              [-66,53.5,45,28],[0,53.5,51,32]]){
        carton(rack,x,y,0,w,h,34);
    }
    // A conspicuously vacant bay corresponds to the missing drive belt.
    const empty=group(rack,66,54,0);
    box(empty,0,.4,0,54,.8,35,'#FFEACC',false);
    const signal=box(empty,0,-3,23,56,6,2,orange,false);
    return signal;
}

function mapFloor(parent){
    // A shallow, chamfered map with a printed grid and an aisle in front.
    const plate=roundBox(parent,0,-8,0,239,166,14,12,
        ['#B3CDE9','#365B8C','#5989BD'],navy);
    plate.rotation.x=-half;
    const floor=roundBox(parent,0,-.8,0,234,161,1.6,10,'#F9FCFF',false);
    floor.rotation.x=-half;
    // Leave the steel edge visible around the inset print.
    decal(parent,0,.12,0,230,158,(c,w,h)=>{
        c.strokeStyle='#D3E5F4'; c.lineWidth=1.15;
        for(let x=15;x<w;x+=20){c.beginPath();c.moveTo(x,4);c.lineTo(x,h-4);c.stroke();}
        for(let y=9;y<h;y+=20){c.beginPath();c.moveTo(4,y);c.lineTo(w-4,y);c.stroke();}
        c.fillStyle='#D3E3F8'; c.fillRect(13,10,205,45);
        c.strokeStyle='#87B4DF';c.lineWidth=2;
        c.strokeRect(7,76,53,47);c.strokeRect(162,76,58,47);
        c.beginPath(); c.moveTo(33,100);c.lineTo(33,127);
        c.quadraticCurveTo(33,137,43,137);c.lineTo(180,137);
        c.quadraticCurveTo(191,137,191,126);c.lineTo(191,112);
        c.strokeStyle='#67C7B5';c.lineWidth=4;c.setLineDash([6,7]);c.stroke();
        c.setLineDash([]);c.fillStyle=mint;c.beginPath();c.arc(33,100,6,0,2*Math.PI);c.fill();
        c.beginPath();c.moveTo(181,114);c.lineTo(191,99);c.lineTo(201,114);c.closePath();c.fill();
    }).rotation.x=-half;
    const lights=[];
    for(const x of [-54,-12,30,72]){
        const arrow=group(parent,x,.6,58);
        for(const direction of [-1,1])rod(arrow,[-4,0,direction*6],[3,0,0],2.2,'#208D86');
        lights.push(arrow);
    }
    return lights;
}

// This floating inventory card sits above the miniature, in the same 3D
// space. The contact is measured on its moving button, including the press.
function inventory(root,locale){
    const card=group(root,6,211,4);
    card.name='Příjem zboží';
    card.rotation.y=-.28;
    card.userData.finish='smooth';
    roundBox(card,0,0,0,192,103,10,12,white,'#416893');
    poly(card,[[-14,-50],[0,-63],[14,-50]],0,6,white,false);
    decal(card,0,0,5.25,192,103,(c,w)=>{
        c.fillStyle=navy;c.font=printFont(25);c.textBaseline='middle';
        c.fillText(locale==='en'?'Filters':'Filtry',17,28);
        c.fillText(locale==='en'?'Belts':'Řemeny',17,74);
        c.fillStyle='#D6E4F3';c.fillRect(16,51,w-32,1.65);
    });
    const pass=group(card,58,23,6);
    roundBox(pass,0,0,0,49,32,1.7,14,'#D8F4EA',false);
    const tick=group(pass,0,0,1.6);
    rod(tick,[-10,1,0],[-3,-6,0],2.65,mint);rod(tick,[-4,-6,0],[10,7,0],2.65,mint);
    const exception=group(card,58,-23,8);
    exception.name='Jeden chybějící řemen';
    const button=roundBox(exception,0,0,0,50,33,5,14,orange,false);
    const shortfall=decal(exception,0,0,2.7,49,32,(c,w,h)=>{
        c.font=printFont(25);c.textAlign='center';c.textBaseline='middle';
        c.fillStyle='#FFFFFF';c.fillText('−1',w/2,h*.48);
    });
    const amber=new T.Color(orange);
    const point=(part,x,y,z)=>root.worldToLocal(part.localToWorld(v(x,y,z)));
    root.userData.emphasis=()=>root.localToWorld(point(card,-49,51,0));
    return {
        target:()=>point(exception,12,0,3.2),
        facing:()=>card.getWorldQuaternion(new T.Quaternion()),
        update(ms){
            const tap=arc(ms,1080,1400);
            tick.scale.setScalar(ease(ms,435,745)+.16*arc(ms,615,975));
            exception.position.z=8-2.25*tap;
            const scan=ease(ms,740,1010);
            button.material.color.set('#DCE7F4').lerp(amber,scan);
            shortfall.material.opacity=scan;
            card.position.y=211+3*arc(ms,220,1920);
        }
    };
}

export function warehouse(lift,locale='cs'){
    const root=group();root.name='Přehled skladu';root.rotation.y=1.53;
    const floor=group(root,0,15,0);
    const lights=mapFloor(floor),signal=shelves(floor);
    const status=inventory(root,locale);
    const truck=lift.root;
    truck.name='Příjem zásilky';
    truck.rotation.y=0;
    truck.scale.setScalar(.365);
    floor.add(truck);
    carton(lift.carriage,84,22,0,76,65,73);
    function update(ms){
        const travel=ease(ms,420,2110);
        truck.position.set(-61+104*travel,.25,20);
        lift.carriage.position.y=11+34*(ease(ms,200,655)-ease(ms,1890,2360));
        for(const [i,light] of lights.entries()){
            const bounce=arc(ms,350+325*i,980+325*i);
            light.scale.setScalar(.6+.58*bounce);
        }
        signal.scale.y=1+.64*arc(ms,1120,1800);
        status.update(ms);
    }
    return {root,update,target:status.target,screen:status.facing};
}
