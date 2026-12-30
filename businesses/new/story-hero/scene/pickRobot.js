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
export function pickRobot(scene,camera,rig,rect,clientX,clientY){
    if(!rect.width||!rect.height||!rig.base.visible)return false;
    pointer.set(2*(clientX-rect.left)/rect.width-1,1-2*(clientY-rect.top)/rect.height);
    if(Math.abs(pointer.x)>1||Math.abs(pointer.y)>1)return false;
    ray.setFromCamera(pointer,camera);
    ray.near=camera.near;ray.far=camera.far;
    rig.base.traverseVisible(intersect);
    if(!hits.length)return false;
    for(const hit of hits)ray.far=Math.min(ray.far,hit.distance);
    hits.length=0;
    // A held tool or the current prop may hide the character after an orbit.
    for(const root of scene.children){
        if(root===rig.base)continue;
        root.traverseVisible(intersect);
        if(hits.length){hits.length=0;return false;}
    }
    return true;
}
