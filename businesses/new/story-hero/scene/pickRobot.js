import {T} from './kit.js';

const ray=new T.Raycaster(),pointer=new T.Vector2(),hits=[];
const revisions=new WeakMap();

const solid=material=>material.visible&&material.depthWrite;
function intersect(mesh){
    if(!mesh.isMesh)return;
    const {material}=mesh;
    if(Array.isArray(material)?!material.some(solid):!solid(material))return;
    // The swept sleeves and unrolling tape change vertices in place.
    // Three caches their bounding spheres until we explicitly refresh them.
    const geometry=mesh.geometry,position=geometry.attributes.position;
    if(position.version && revisions.get(position)!==position.version){
        geometry.computeBoundingSphere();
        if(geometry.boundingBox)geometry.computeBoundingBox();
        revisions.set(position,position.version);
    }
    mesh.raycast(ray,hits);
}

// Use the matrices from the last rendered frame and the entire model canvas,
// including overscan. Only solid geometry blocks a click through light or ink.
export function pickRobotHead(scene,camera,rig,canvas,clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||!canvas.width||!canvas.height||!rig.base.visible)return false;
    // Sample the centre of the rendered pixel. After panning, an exact
    // subpixel ray along a shared vertex can fall between adjacent faces.
    const x=Math.floor((clientX-rect.left)*canvas.width/rect.width);
    const y=Math.floor((clientY-rect.top)*canvas.height/rect.height);
    if(x<0||y<0||x>=canvas.width||y>=canvas.height)return false;
    pointer.set((2*x+1)/canvas.width-1,1-(2*y+1)/canvas.height);
    ray.setFromCamera(pointer,camera);
    ray.near=camera.near;ray.far=camera.far;
    rig.base.traverseVisible(intersect);
    if(!hits.length)return false;
    // The head includes its shell, face and eyes. A nearer arm or the torso
    // must block it just like a prop, even when viewing the robot from below.
    const closest=hits.reduce((a,b)=>a.distance<=b.distance?a:b);
    hits.length=0;
    let part=closest.object;
    while(part&&part!==rig.head)part=part.parent;
    if(!part)return false;
    ray.far=closest.distance;
    // A held tool or the current prop may hide the character after an orbit.
    for(const root of scene.children){
        if(root===rig.base)continue;
        root.traverseVisible(intersect);
        if(hits.length){hits.length=0;return false;}
    }
    return true;
}
