import {printFont} from './lettering.js';
import {group,box,decal} from './kit.js';

// A loose shop drawing lies flat on the worktop. Keep its rotated front
// corner clear of the tape housing, which travels along the positive Z edge.
export function workshopPlan(root,top) {
    const plan=group(root,-3,top,-12);
    plan.name='Workshop plan';
    plan.userData.finish='paper';
    plan.rotation.y=-.115;
    const W=140,H=84;
    box(plan,0,.5,0,W,1,H,['#A2BBD6','#A2BBD6','#295888'],false);
    const print=decal(plan,0,1.08,0,W,H,(c,w,h)=>{
        const ink='#FFFFFF',guide='#C4E8FF',grid='#46749D';
        const segment=(x,y,u,v)=>{
            c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
        };
        c.strokeStyle=grid; c.lineWidth=.62;
        for(let x=14;x<w-4;x+=10)segment(x,4,x,h-4);
        for(let y=14;y<h-4;y+=10)segment(4,y,w-4,y);
        c.strokeStyle=guide;
        c.lineWidth=.95;
        c.strokeRect(4,4,w-8,h-8);
        // Front elevation and plan view of this table, dimensioned in millimetres.
        c.strokeStyle=ink;
        c.lineWidth=2.1;
        c.strokeRect(11,28,69,7);
        for(const x of [17,68])c.strokeRect(x,35,6,40);
        c.strokeRect(95,29,30,45);
        c.lineWidth=1.15;
        c.strokeStyle=guide;
        for(const x of [100,120])for(const y of [35,68]){
            segment(x-2,y,x+2,y); segment(x,y-2,x,y+2);
        }
        segment(11,12,11,24); segment(80,12,80,24);
        segment(11,17,28,17); segment(63,17,80,17);
        segment(8,20,14,14); segment(77,20,83,14);
        c.fillStyle=ink; c.textAlign='center'; c.textBaseline='middle';
        c.font=printFont(13);
        c.fillText('1200',45.5,17);
        segment(85,4,85,80);
        segment(95,21,95,25); segment(125,21,125,25);
        segment(92,23,128,23);
        c.fillText('800',110,15);
    });
    print.rotation.x=-Math.PI/2;
}
