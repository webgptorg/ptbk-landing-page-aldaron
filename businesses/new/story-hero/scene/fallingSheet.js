import {arc,ease} from './kit.js';

// Start from the launch pose on every frame. This keeps the flutter and
// landing reversible when the scene is sampled again for the orbit camera.
export function settleSheet(page,f,front,mail,x,y,z){
    const sheet=page.userData.fallingSheet;
    const {width,height:h}=sheet;
    // The blurred floor only changes during the last part of the descent.
    sheet.contact=Math.max(0,f-.55);
    const air=arc(f,0,.9),fall=ease(f,.04,.89),slide=ease(f,.72,1);
    const sway=Math.sin(f*3.4*Math.PI)*air;
    const move=ease(f,0,.3);
    if(front){
        page.position.x+=(-155-x)*arc(f,-.03,.86)+9*sway+29*slide;
    }else page.position.x+=-8*air-6*sway+(mail?-8:13)*slide;
    page.position.z+=front?(y-z)*move+10*slide:(mail?16:10)*ease(f,0,.53)+2*slide;
    page.rotation.x=-Math.PI*.5*ease(f,front?.14:.24,.88)+(front?.38:.16)*sway;
    page.rotation.y=front?.27*air-.08*sway:0;
    page.rotation.z+=.47*sway+(front?.25:.13)*slide;
    // The paper rocks on its low edge before its flat skid.
    page.updateMatrix();
    const m=page.matrix.elements;
    const support=width*.5*Math.abs(m[1])+h*.5*Math.abs(m[5])+.5*Math.abs(m[9])+.56;
    page.position.y=support+(page.position.y-support)*(1-fall);
}

// Project all four corners onto the same ground plane as the feet. This
// is drawn on the blurred reflection layer behind the depth-tested scene.
export function sheetShadows(floor,camera,sheets){
    if(!sheets.length)return;
    const ctx=floor.getContext('2d');
    ctx.save();
    ctx.fillStyle='#153865';
    for(const page of sheets){
        const {contact,width,height}=page.userData.fallingSheet;
        if(!page.visible||!contact)continue;
        const altitude=page.matrixWorld.elements[13];
        if(altitude>60)continue;
        ctx.globalAlpha=.23*(1-ease(altitude,1,60));
        ctx.beginPath();
        const point=page.position.clone();
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
            point.set(x*(width/2+1.6),y*(height/2+1.6),0).applyMatrix4(page.matrixWorld);
            point.x+=2+.14*point.y;
            point.z+=1+.08*point.y;
            point.y=0;
            point.project(camera);
            ctx.lineTo((1+point.x)*floor.width/2,(1-point.y)*floor.height/2);
        }
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}
