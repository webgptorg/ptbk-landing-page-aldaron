import {printFont} from './lettering.js';
import {settleSheet} from './fallingSheet.js';
import {items,total,amount} from './invoice.js';
import {T,group,box,roundBox,cyl,rod,poly,decal,ease,arc} from './kit.js';

// Every sheet, board and binding lives in object space. Local +Z points out
// of the printed face, so the ink and the robot's contact share one frame.
const line='#29476C', blue='#254E83', pale='#EAF3FF', white='#FFFFFF';
const paper=['#FCFDFF','#ACC7E9','#EAF3FF'];
const steel=['#C9DEFA','#7EA6D8','#E5F0FF'];
const navy=['#254E83','#7EA6D8','#A9C6EA'];
const peach=['#FFBC66','#D88137','#FFE2A7'];
const red=['#F76A4E','#CB512E','#FF9363'];
const mint=['#59C7B5','#269E91','#99E2D6'];
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const local=(root,part,x,y,z)=>root.worldToLocal(part.localToWorld(vec(x,y,z)));
function stage(angle=1.285) {
    const root=new T.Group();
    root.rotation.y=angle;
    return root;
}
function disk(parent,x,y,z,r,d,tone,edge=line) {
    const color=Array.isArray(tone)?[tone[1],tone[1],tone[0]]:tone;
    const obj=cyl(parent,x,y,z,r,r,d,color,edge,40);
    obj.rotation.x=Math.PI/2;
    return obj;
}
function type(c,str,x,y,size,color=blue,align='left',max=300) {
    c.fillStyle=color;
    c.font=printFont(size,false,'Barlow, Arial, sans-serif');
    c.textAlign=align;
    c.textBaseline='alphabetic';
    c.fillText(str,x,y,max);
}
function rect(c,x,y,w,h,tone,radius=0) {
    c.fillStyle=tone;
    c.beginPath(); c.roundRect(x,y,w,h,radius); c.fill();
}
function rows(c,x,y,widths,step=12,color='#A6BFDF',thick=4.5) {
    widths.forEach((w,i)=>rect(c,x,y+i*step,w,thick,color,thick*.5));
}
function path(c,pts,color,width) {
    c.strokeStyle=color; c.lineWidth=width; c.lineCap=c.lineJoin='round';
    c.beginPath();
    for(const [x,y] of pts) c.lineTo(x,y);
    c.stroke();
}
function tick(parent,x,y,z,size,color,weight) {
    const mark=group(parent,x,y,z);
    function segment(a,b) {
        const part=group(mark,...a,0);
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        part.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);
        roundBox(part,length/2,0,0,length+weight,weight,1,weight*.48,color,false);
        return part;
    }
    const corner=[-.14*size,-.34*size];
    const short=segment([-.5*size,-.03*size],corner);
    const long=segment(corner,[.5*size,.39*size]);
    return (t,pop=1)=>{
        mark.visible=t>0;
        mark.scale.setScalar(pop);
        short.scale.x=Math.max(.001,Math.min(1,t/.35));
        long.scale.x=Math.max(.001,(t-.35)/.65);
        long.visible=t>.35;
    };
}

// Each cue specifies start, duration, destination XYZ, roll, width, height, ink and path.
// Each sheet starts in its own slot. It clears the rim before yawing out
// sideways. Some catch against the lip, others escape the pile completely.
function spillPages(root,specs,kind='receipts'){
    const mail=kind==='mail',billing=kind==='invoice';
    const origin=vec(...(mail?[0,247,-6]:billing?[-40,258,0]:[-44,246,5]));
    const accentPoint=origin.clone();
    root.userData.emphasis=()=>root.localToWorld(accentPoint.clone());
    return specs.map(([start,duration,x,y,z,angle,width,h,accent,path],i)=>{
        const page=group(root);
        roundBox(page,0,0,0,width,h,1,4,i%2?paper:['#EDF5FF','#BCD1E9','#FCFDFF'],'#56779F');
        decal(page,0,0,.62,width,h,(c,w,h)=>{
            if(billing){
                rect(c,8,10,w*.48,6,accent,2);
                rows(c,8,25,[w-16,w-24,w-19],9,'#94B2D7',3.6);
                rect(c,8,54,w-16,1.3,'#9EB4D0');
                rect(c,w*.43,60,w*.57-8,8,accent,2);
            }else if(mail){
                const r=w<93?8:10.5;
                rect(c,9,10,2*r,2*r,accent,r);
                rows(c,18+2*r,11,[w-28-2*r,w-41-2*r],10,'#6282AA',4.6);
                rows(c,10,39,[w-22,w-36,w-27,w-48],11,'#B3CAE5',4.2);
            }else{
                rect(c,10,11,26,6,accent,3);
                rows(c,11,30,[w-22,w-36,w-27,w-33],10,'#96B3D5',4);
                rect(c,10,76,w-20,1.3,'#ABBFD9');
                for(let j=0;j<14;j++)rect(c,11+3.3*j,83,j%3?1.5:2.4,14,'#486991');
            }
        });
        page.traverse(node=>{node.userData.ignoreBounds=true;node.userData.fitOrbit=true;});
        const falling=path==='fall',front=path==='front',loose=path==='loft';
        const falls=falling||front;
        const release=start+duration*(front?.53:.66),descent=820;
        if(falls)page.userData.fallingSheet={width,height:h,contact:0};
        const launchX=Math.max(-96+width/2,Math.min(96-width/2,x));
        const startY=h/2+12,high=front?(mail||billing?310:318):falling?284:y;
        const animate=ms=>{
            const t=(ms-start)/duration;
            // Keep the quick burst and give escaping pages a longer
            // flutter down. At rest local +Z, the printed face, points up.
            const rise=ease(t,0,.54),drift=ease(t,.25,.71);
            const flutter=arc(t,.37,.98);
            const roll=loose?ease(t,.66,.96):0;
            if(i===0)accentPoint.copy(origin);
            page.visible=t>0;
            page.scale.y=.35+.65*ease(t,0,.4);
            page.position.set(
                launchX+(x-launchX)*drift,
                startY+(high-startY)*rise+(loose||falls?15:7)*arc(t,.3,.85),
                z+(mail?8:-11)*roll
            );
            page.rotation.set(roll*.16,(mail?-.23:.14)*roll,
                angle*ease(t,.36,.83)+(falling?1.35:(i%2?.2:-.23))*flutter,'YXZ');
            if(falls){
                const f=Math.max(0,Math.min(1,(ms-release)/descent));
                settleSheet(page,f,front,mail,x,y,z);
            }
            // In split view the folder itself crosses the edge. Fan loose
            // pages closer to it so their flight stays clear of the headline.
            if(root.userData.compactSpill && page.position.x<0)page.position.x*=.5;
            if((path==='spark'||(billing&&path==='loft'))&&t>.23){
                const tip=local(root,page,billing?width*.32:width*.19,h/2,1);
                // A new sheet takes the emphasis once it clears the pile.
                accentPoint.lerp(tip,ease(t,.43,.65));
            }
        };
        // At high elevations the widest part of the flight can lie outside
        // both the pile and the final footprint. Cache the swept corners in
        // object space so a rotated camera stays still throughout the shot.
        if(falls){
            const points=root.userData.orbitPoints??=[];
            const end=release+descent;
            for(let ms=start+duration*.35;ms<end;ms+=32){
                animate(ms);
                page.updateMatrix();
                for(const u of [-width/2,width/2])for(const w of [-h/2,h/2])
                    points.push(vec(u,w,0).applyMatrix4(page.matrix));
            }
            animate(0);
        }
        return animate;
    });
}

// The papers sit in individual slots in a folded manila sleeve. Moving the
// top receipt also moves the point tracked by the magnifying glass.
function receipts(locale) {
    const root=stage();
    poly(root,[[-109,0],[-109,198],[-107,203],[-102,205],[-42,205],[-26,186],[99,186],[105,184],[108,179],[108,0]],-19,4,['#D8792F','#AD5829','#F2A259'],line);
    box(root,0,4,0,216,8,36,peach,line);
    for(const x of [-106,106]) box(root,x,69,0,4,126,37,['#DF812F','#D8792F','#FFE8B4'],line);
    const slip=(x,y,z,w,h,angle,fill)=>{
        const page=group(root,x,y,z);
        page.rotation.z=angle;
        roundBox(page,0,0,0,w,h,2.8,4,fill,line);
        return page;
    };
    const spill=spillPages(root,[
        [155,610,-13,248, .2,-.18,89,131,'#57BEAF','spark'],
        [411,870,-169,0,-15.5,-.09,66,100,'#E89836','fall'],
        [711,670,-19,84,2.1,-1.16,62,99,'#5F8FC5','front'],
        [649,575,59,217,-1.8,-.52,81,114,'#5F8FC5'],
        [1105,610,-83,214,-7.2,.89,82,132,'#3BAF9E'],
        [1390,870,-125,318,-13.6,-.29,81,111,'#5F8FC5','loft']
    ]);
    const left=slip(-36,117,-11,110,197,.105,['#EAF3FF','#AAC8EB','#EFF6FF']);
    const right=slip(40,119,-4,102,197,-.107,['#EFF6FF','#AAC8EB','#EAF3FF']);
    for(const page of [left,right]) decal(page,0,65,1.58,85,54,c=>rows(c,3,11,[69,52,73],13));
    const sheet=slip(2,136,5,121,220,0,paper);
    decal(sheet,0,40,1.62,121,140,c=>{
        type(c,locale==='en'?'RECEIPT':'ÚČTENKA',13,31,18,blue,'left',95);
        rows(c,13,44,[92,58,77,64,70],13,'#829FC3',4.5);
    });
    const lip=group(root,0,0,20);
    lip.rotation.x=.056;
    poly(lip,[[-105,0],[-109,3],[-111,6],[-114,146],[-113,151],[-109,155],[-104,156],[-46,156],[-41,155],[-37,152],[-22,137],[102,137],[108,135],[111,130],[111,125],[108,8],[106,3],[101,0]],0,4,peach,line);
    decal(lip,0,82,2.2,220,146,c=>{
        path(c,[[4,8],[65,8],[82,26],[212,26]],'#FFE8B4',3.3);
        path(c,[[12,142],[205,142]],'#DF862E',1.6);
    });
    roundBox(lip,-5,65,2.9,113,45,1.3,5,'#FFFBEE','#C77B2E');
    decal(lip,-5,65,3.8,109,40,c=>type(c,locale==='en'?'Receipts':'Doklady',54.5,28,23,line,'center',100));
    return {root,update(ms){
        spill.forEach(animate=>animate(ms));
        sheet.position.y=136+26*(ease(ms,630,1260)-ease(ms,1690,2230));},
        target(t){return local(root,sheet,28-33*t,48+26*t,4);}};
}

function invoice(locale) {
    const en=locale==='en';
    const figure=en?new Intl.NumberFormat('en-GB').format:amount;
    const root=stage();
    // Pending invoices arrive behind the bill being verified. The older
    // sheets fly left so both the amount and the keypad stay legible.
    const spill=spillPages(root,[
        [310,700,-59,251,-9,.33,94,105,'#4A8BC1','spark'],
        [570,1040,-150,0,-23.5,-.35,64,80,'#E79B37','fall'],
        [1300,620,-15,66,-7.5,-1.11,71,95,'#3A8BC1','front'],
        [945,775,39,237,-13,-.39,86,117,'#399F90'],
        [1440,845,-81,171,-18,.93,87,105,'#5C86BE'],
        [1750,895,-96,284,-22,-.31,74,89,'#D88340','loft']
    ],'invoice');
    poly(root,[[-94,0],[94,0],[94,197],[33,258],[-94,258]],0,12,paper,line);
    poly(root,[[33,257],[33,197],[93,197]],7.3,2,['#B4D1EE','#739CD2','#DCEBFE'],line);
    decal(root,0,129,6.2,188,258,c=>{
        type(c,en?'INVOICE':'FAKTURA',18,42,23,blue,'left',105);
        items.forEach(([name,value],i)=>{
            type(c,en&&name==='Servis'?'Service':name,17,79+i*25,17,blue);
            type(c,figure(value),168,79+i*25,18,line,'right');
        });
        rect(c,17,118,152,1.8,'#AAC3E5');
        type(c,en?'CZK '+figure(total):figure(total)+' Kč',168,150,26,line,'right',152);
        type(c,en?'Account number':'Číslo účtu',17,180,15,'#5274A2');
    });
    roundBox(root,0,43,6.95,157,46,1.4,6,'#FFE2B5','#EC9847');
    decal(root,-17,43,7.85,109,42,c=>type(c,'•••• 8173',3,29,23,'#7F4223','left',104));
    const warn=group(root,55,43,10);
    warn.userData.finish='smooth';
    disk(warn,0,0,0,15,4,'#F6892A');
    decal(warn,0,0,2.2,24,28,c=>type(c,'!',12,22,23,white,'center'));
    return {root,update(ms){
        spill.forEach(animate=>animate(ms));
        warn.scale.setScalar(1+.32*arc(ms,920,1400)+.16*arc(ms,1390,1870));},
        target(t){return vec(103+12*t,132+5*t,35);}};
}

function mail() {
    const root=stage();
    // The opening, letter and outer flaps occupy separate parallel layers.
    poly(root,[[-110,0],[-110,159],[-7,245],[-2,247],[4,247],[9,245],[110,159],[110,0]],-9,5,['#8EB5EB','#628EC7','#A9C6EA'],line);
    box(root,0,2,0,219,4,18,steel,line);
    for(const x of [-108.55,108.55]) box(root,x,80,0,4,157,19,steel,line);
    const first=180;
    const arrivals=[
        [408,610,-12,71,-2.4,-.54,85,81,'#4C9FD0','front'],
        [619,760,-48,255,-.9,.32,96,132,'#47B9A6','spark'],
        [770,1010,-164,0,2.1,.65,72,67,'#F9AB45','fall'],
        [1128,730,-77,249,-3.9,.88,131,116,'#4774AE'],
        [1402,841,-151,333,.6,-.65,88,79,'#598FCA','loft'],
        [1602,671,29,272,-5.4,-.12,97,98,'#EF9153']
    ];
    const starts=[first,...arrivals.map(([ms])=>ms)];
    const spill=spillPages(root,arrivals,'mail');
    const sheet=group(root,0,130,4.77);
    roundBox(sheet,0,0,0,181,198,3,5,paper,line);
    decal(sheet,0,0,1.69,181,198,c=>{
        rect(c,15,18,31,31,'#FF9837',16);
        rows(c,59,25,[88,62],13,'#42679C',6);
        rows(c,18,68,[145,114],16,'#B9D2F2',7);
    });
    poly(root,[[-110,159],[0,71],[110,159],[110,8],[108,3],[103,0],[-103,0],[-108,3],[-110,8]],10,4,['#BBD6F8','#628EC7','#DFEDFF'],line);
    poly(root,[[-108,4],[-11,89],[-6,92],[-1,93],[4,93],[10,90],[108,4],[104,1],[101,0],[-101,0],[-105,1]],13,2,['#E7F1FF','#97B8E5','#F5FAFF'],line);
    decal(root,0,47,14.18,190,75,c=>path(c,[[9,72],[86,6],[91,3],[98,3],[104,6],[182,72]],white,1.6));
    const badge=group(root,64,151,16);
    badge.userData.finish='smooth';
    disk(badge,0,0,0,27,6,red);
    const digits=Array.from({length:7},(_,i)=>
        decal(badge,0,0,3.18,44,43,c=>type(c,String(i+1),22,33,33,white,'center')));
    // The palm takes the exposed corner. It follows the sheet until it
    // releases it, then the letter settles back into the envelope.
    return {root,update(ms){
        spill.forEach(animate=>animate(ms));
        const firstPage=ease(ms,first,first+355);
        sheet.visible=ms>first;
        sheet.scale.y=.35+.65*firstPage;
        sheet.position.y=47+83*firstPage+33*(ease(ms,913,1520)-ease(ms,1810,2330));
        const n=starts.reduce((count,start)=>count+Number(ms>=start),0);
        badge.visible=n>0;
        digits.forEach((letter,i)=>letter.visible=i===n-1);
        const age=ms-(starts[n-1]??first);
        badge.scale.setScalar((.54+.46*ease(ms,first,first+100))*(1+.19*arc(age,0,214)));
    },target(){return local(root,sheet,86,72,0);},
      grip:()=>sheet.getWorldQuaternion(new T.Quaternion())};
}

function quote(locale) {
    const root=stage();
    roundBox(root,0,131,0,187,262,16,11,navy,line).userData.finish='enamel';
    roundBox(root,0,131,9.5,162,230,3,4,paper,line);
    const clip=group(root,0,262,15);
    clip.userData.finish='steel';
    const cap=[[-48,-33],[-42,2],[-18,2]];
    for(let i=0;i<=18;i++) cap.push([-18*Math.cos(Math.PI*i/18),2+19*Math.sin(Math.PI*i/18)]);
    cap.push([42,2],[48,-33]);
    // The clip bridges the spine across the back and the top sheet.
    roundBox(root,0,263,2,76,6,23,2,steel,line);
    poly(clip,cap,0,5,steel,line);
    disk(clip,0,3,2.8,7,1.3,pale);
    decal(root,0,131,11.22,162,230,c=>{
        type(c,locale==='en'?'QUOTE':'NABÍDKA',15,56,24,blue,'left',139);
        for(let i=0;i<3;i++) {
            const y=77+i*31;
            rect(c,16,y,19,19,'#83B5B1',3);
            rect(c,17.4,y+1.4,16.2,16.2,'#E7F5F1',2);
            rows(c,51,y+6,[[87,61,73][i]],12,'#A7C1DE',6);
        }
        rect(c,11,178,140,36,'#FFE5B5',5);
        type(c,locale==='en'?'CZK 36,000':'36 000 Kč',81,203,22,line,'center',130);
    });
    const marks=[0,1,2].map(i=>tick(root,-52,160-i*31,12.25,19,'#128674',3.6));
    const underline=group(root,-49,36,12.36);
    roundBox(underline,49,0,0,98,4,1.4,1.9,'#F09528',false);
    return {root,update(ms,t){
        marks.forEach((mark,i)=>mark(ease(ms,690+i*255,990+i*255)));
        underline.visible=t>0;
        underline.scale.x=Math.max(.001,t);
    },target(t){return vec(-49+98*t,36,13.2);}};
}

function identity(locale) {
    const root=stage(1.245);
    root.userData.finish='enamel';
    // Centre the three marks between the two strap tips in object space.
    root.userData.emphasis=()=>root.localToWorld(vec(-1,296,-3));
    poly(root,[[-20,161],[-80,284],[-55,292],[16,166]],-6,5,['#F49A3C','#DB7929','#FFD187'],line).userData.finish='linen';
    poly(root,[[-17,160],[53,298],[78,285],[12,156]],0,5,peach,line).userData.finish='linen';
    rod(root,[1,179,2.7],[61,281,2.7],.85,'#FFDDA2');
    roundBox(root,0,83,0,211,166,12,13,paper,line);
    roundBox(root,0,145,6.6,211,42,3.7,10,navy,line);
    box(root,0,134,7,211,20,3.3,'#254E83',false);
    roundBox(root,0,147,9.1,66,14,1.9,6.5,'#213E69',line);
    roundBox(root,0,165,11,35,42,5,5,['#9EBCE2','#7496C2','#E7F1FF'],line);
    box(root,0,177,4,26,10,13,steel,false);
    disk(root,0,173,13.4,5,1.5,line,false);
    decal(root,-45,79,6.25,96,66,c=>{
        type(c,'Linda',5,26,24,blue); type(c,locale==='en'?'Purchasing':'Nákup',5,54,19,'#5A7295','left',89);
    });

    // The portrait starts threaded into both retaining lips. The gripper
    // seats it flush against the left stop, then the confirmation appears.
    roundBox(root,51,63,6.65,87,95,1,6,'#DFEAF9',false);
    box(root,8,63,10,4,98,8,steel,false);
    for(const direction of [-1,1]){
        box(root,53,63+47*direction,10,93,4,8,steel,false);
        roundBox(root,53,63+45*direction,14,95,8,2,3,steel,'#7896BC');
    }
    const portrait=group(root);
    roundBox(portrait,0,0,0,81,88,3.6,5,['#D1E6FA','#86A8D8','#E8F4FF'],line);
    decal(portrait,0,0,2,78,82,c=>{
        rect(c,22,9,34,34,blue,17);
        c.fillStyle=blue; c.beginPath(); c.moveTo(8,78); c.quadraticCurveTo(10,46,39,46);
        c.quadraticCurveTo(68,46,70,78); c.fill();
    });
    roundBox(portrait,49,0,0,25,26,4,4,peach,'#B46A27');
    const pass=group(root,-54,24,10);
    pass.userData.finish='smooth';
    disk(pass,0,0,0,21,6,mint);
    const mark=tick(pass,0,0,3.6,22,white,5);
    return {root,
        target:()=>local(root,portrait,60,0,0),
        grip:()=>portrait.getWorldQuaternion(new T.Quaternion()),
        update(ms){
            portrait.position.set(114-62*ease(ms,925,1500),63,10);
            pass.visible=ms>1500;
            pass.scale.setScalar(.54+.46*ease(ms,1500,1720)+.16*arc(ms,1600,1930));
            mark(ease(ms,1560,1800));
        }
    };
}

function book() {
    const root=stage(Math.PI/4+.018);
    const width=131, theta=.31, slices=24;
    const c=Math.cos(theta),s=Math.sin(theta);
    // The fore-edges open toward the reader (+Z). The gutter is recessed
    // and both boards wrap around a single curved spine at the back.
    const arch=x=>24*(x/width)*(1-x/width);
    const edge=(x,z)=>[x*c-Math.sign(x)*z*s,Math.abs(x)*s+z*c];
    const back=(w,r)=>{
        const curve=[];
        for(let i=-6;i<=6;i++){
            const angle=theta*i/6;
            curve.push([r*Math.sin(angle),-r*Math.cos(angle)]);
        }
        return [edge(-w,-r),...curve,edge(w,-r)];
    };
    const volume=group(root,0,116,0);
    volume.rotation.x=Math.PI/2;
    const cover=poly(volume,[...back(135,12),...back(135,17).reverse()],0,232,
                     ['#315587','#315587','#628EC7'],line);
    const paperFace=[];
    for(let i=-slices;i<=slices;i++){
        const x=width*i/slices;
        paperFace.push(edge(x,arch(Math.abs(x))));
    }
    const pages=poly(volume,[...paperFace,...back(width,11.9).reverse()],0,219,
                     ['#BAD2EF','#B2CCEC','#FCFDFF'],line);
    // Soft occlusion in the fold and a darker strip of cloth on the spine.
    for(const [mesh,shade,span] of [[pages,'#C6DAF3',16],[cover,'#1B3C71',13]]){
        const {position,color}=mesh.geometry.attributes;
        const tint=new T.Color(shade),base=new T.Color();
        for(let i=0;i<position.count;i++){
            const x=Math.abs(position.getX(i));
            if(x<span)base.fromBufferAttribute(color,i).lerp(tint,1-x/span).toArray(color.array,3*i);
        }
    }
    let right;
    for(const sign of [-1,1]) {
        const half=group(root);
        half.rotation.y=-sign*theta;
        if(sign===1) right=half;
        const page=decal(half,sign*width/2,116,.32,width,219,c=>{
            if(sign<0){
                rows(c,18,27,[62],10,blue,8);
                rows(c,18,56,[93,76,90,58,86,67],15,'#B7CCE6',5);
            } else {
                type(c,'18',17,39,34,blue);
                rows(c,17,59,[86,70,89],13,'#AEC6E4',4.8);
                rows(c,17,131,[56,89,72],14,'#AEC6E4',4.8);
            }
        });
        page.geometry.dispose();
        page.geometry=new T.PlaneGeometry(width,219,slices,1);
        const pos=page.geometry.attributes.position;
        for(let i=0;i<pos.count;i++)pos.setZ(i,arch(Math.abs(pos.getX(i)+page.position.x)));
    }
    const ribbon=group(right,87,224,arch(87)+1);
    ribbon.rotation.y=Math.atan2(arch(73)-arch(101),28);
    poly(ribbon,[[-14,3],[14,3],[14,-66],[0,-51],[-14,-66]],0,1.8,peach,'#BF752F');
    const marks=[];
    const at=x=>arch(x)+.58;
    for(let i=0;i<8;i++) {
        const a=16+11.5*i,b=a+11.5;
        const segment=group(right,a,121,at(a));
        segment.rotation.y=-Math.atan2(at(b)-at(a),b-a);
        const len=Math.hypot(b-a,at(b)-at(a));
        box(segment,len/2,0,0,len+.02,17,.4,'#FFD28B',false);
        marks.push(segment);
        rod(right,[a,121,at(a)+.32],[b,121,at(b)+.32],2.35,'#C0772F');
    }
    return {root,update(ms,t){
        marks.forEach((g,i)=>{g.visible=t*8>i;g.scale.x=Math.max(.001,Math.min(1,t*8-i));});
    },target(t){const x=16+92*t;return local(root,right,x,121,arch(x)+4.9);}};
}

function calendar() {
    const root=stage();
    // Two rigid leaves of the desk stand meet beneath the three wire loops.
    const face=group(root,0,1,29);
    face.rotation.x=-.135;
    const back=group(root,0,1,-29);
    back.rotation.x=.135;
    roundBox(back,0,109,0,204.8,218,8,7,['#648CC2','#345582','#8BACDB'],line);
    box(root,0,4,0,192,7,59,navy,line);
    roundBox(face,0,109,0,206,218,10,9,paper,line);
    roundBox(face,0,190,5.1,206,56,2,9,peach,false);
    box(face,0,171,5.7,205.6,18,1.1,'#FFBC66',false);
    for(const cx of [-66,0,66]){
        disk(face,cx,195,6.6,8,1.4,'#AC642B',false);
        // U-shaped staples return over the hinge to the rear cover.
        for(const [r,tone] of [[5.2,line],[4,blue]]){
            rod(root,[cx,194,-12],[cx,225,-12],r,tone);
            rod(root,[cx,194,12],[cx,225,12],r,tone);
            const arcGeo=new T.TorusGeometry(12,r,8,22,Math.PI);
            const crown=new T.Mesh(arcGeo,new T.MeshBasicMaterial({color:tone}));
            crown.position.set(cx,225,0); crown.rotation.y=Math.PI/2;
            root.add(crown);
        }
        rod(root,[cx-1.6,204,17.1],[cx-1.6,225,17.1],.8,'#9EBEE4');
    }
    decal(face,0,81,5.24,198,160,c=>{
        for(let j=0;j<4;j++)for(let i=0;i<5;i++){
            if(j===2&&i===3) continue;
            rect(c,18+34*i,14+32*j,22,19,i===4?'#FFF0D6':'#BDD3EE',3);
        }
        rect(c,7,150,184,2.4,'#D0DCF0',1);
    });
    disk(face,32,73.5,6.5,19,2.6,peach,'#C47A2A');
    const check=tick(face,32,73.5,8.6,19,line,4.4);
    return {root,update(ms){check(ease(ms,900,1170),1+.18*arc(ms,1190,1550));},
        target(){return local(root,face,32,73.5,9.3);}};
}

function shelving() {
    const root=stage(1.34);
    root.userData.finish='steel';
    const beam=['#83A6D4','#456B99','#DCEBFB'];
    for(const x of [-97,97])for(const z of [-35,35]){
        box(root,x,109,z,12,218,11,beam,line);
        if(z>0) decal(root,x,109,z+5.68,9,202,c=>{
            for(let i=0;i<4;i++) rect(c,2.7,11+57*i,3.8,3.8,blue,2);
        });
    }
    for(let i=0;i<3;i++) box(root,0,21+i*90,0,199,11,67,[blue,'#5F81AE','#B3CDEE'],line);
    box(root,0,218,0,207,6,82,[blue,'#5F81AE','#DCEBFB'],line);
    function parcel(x,shelf,w,h,warm) {
        const d=43, tape=warm?'#F0943B':'#4F7CAF';
        const pack=group(root,x,26.5+90*shelf+h/2,4);
        pack.userData.finish='paper';
        box(pack,0,0,0,w,h,d,warm?['#FFC376','#D88137','#FFE2A7']:['#B3CFF0','#7D9EC7','#E3EFFC'],line);
        box(pack,0,h*.27,d/2+.24,w*.21,h*.45,.45,tape,false);
        box(pack,0,h/2+.24,0,w*.21,.45,d,tape,false);
        decal(pack,0,0,d/2+.23,w,h,c=>{
            rect(c,6,h-17,w*.45,10,'#F9FCFF',1.5);
            rect(c,9,h-13,w*.27,1.6,'#7797BD');
        });
    }
    parcel(-46,0,60,58,true);
    parcel(31,0,77,43,false);
    parcel(-57,1,40,47,false);
    parcel(0,1,47,54,true);
    parcel(58,1,41,54,true);
    return {root,update(){},target(){return vec(0,145,30);}};
}

function map() {
    const root=stage(.99);
    // Each map panel rotates around a real crease. The road positions are
    // shared at both ends of each crease.
    const peaks=[3.5,35.5,3.5,35.5], width=67, depth=192;
    const palette=['#DCEBFE','#B3CFEF','#E8F3FF'];
    const road=[119,92,122,87];
    const route=[149,119,107,105];
    for(let i=0;i<3;i++){
        const wing=group(root,-100.5+i*width,peaks[i],0);
        const dy=peaks[i+1]-peaks[i];
        wing.rotation.z=Math.atan2(dy,width);
        const len=Math.hypot(width,dy);
        const sheet=group(wing);
        sheet.rotation.x=-Math.PI/2;
        box(sheet,len/2,0,0,len,depth,6,[palette[i],'#739CD2','#B3CFEF'],line);
        decal(sheet,len/2,0,3.3,len,depth,(c,w,h)=>{
            if(i===0)rect(c,10,13,35,49,'#83CCB0',2);
            if(i===1)rect(c,48,137,24,49,'#83CCB0',2);
            if(i===2)rect(c,38,12,31,53,'#83CCB0',2);
            path(c,[[0,road[i]],[w,road[i+1]]],white,8);
            if(i!==1)path(c,[[48,0],[39,h]],white,8);
            path(c,[[0,174],[w,174]],white,7);
            const pts=[
                [[24,149],[48,140],[w,route[1]]],
                [[0,route[1]],[38,125],[62,84],[w,route[2]]],
                [[0,route[2]],[36,119],[59,105]]
            ][i];
            path(c,pts,blue,4.7);
            if(i!==1)rect(c,i===0?18:53,route[i===0?0:3]-6,12,12,blue,6);
        });
    }
    const pin=group(root,0,28,5);
    pin.userData.finish='smooth';
    pin.rotation.y=.108;
    const silhouette=[[0,0]];
    const radius=60,center=146;
    for(let i=1;i<13;i++){
        const f=i/13;
        silhouette.push([radius*(1-(1-f)**1.39),center*f]);
    }
    for(let i=0;i<=36;i++){
        const a=i/36*Math.PI;
        silhouette.push([radius*Math.cos(a),center+radius*Math.sin(a)]);
    }
    for(let i=12;i>0;i--) {
        const f=i/13;
        silhouette.push([-radius*(1-(1-f)**1.39),center*f]);
    }
    poly(pin,silhouette,0,20,red,line);
    disk(pin,0,center,10.6,27.5,2,'#FFF9F2',line);
    decal(pin,0,center,10.5,108,108,c=>{
        c.beginPath();c.arc(54,54,45,3.44,4.31);c.strokeStyle='#FFCCA9';c.lineWidth=4;c.stroke();
    });
    return {root,update(ms){pin.position.y=28+29*arc(ms,1340,1980)+6*arc(ms,1980,2220);},
        target(t){return vec(62+19*t,82+8*t,36);}};
}

const factories={'01':receipts,'03':book,'04':shelving,'09':invoice,'10':mail,'11':map,'12':calendar,'14':quote,'16':identity};
export function papers(id,locale='cs') { return factories[id](locale); }
