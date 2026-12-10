import * as T from '../studio/vendor/three.js';
import { arrival, groundHeight, landing } from './plaza.js';

export function travelControls({canvas,scene,camera,architecture,actor,signal,paused,interact,occupants,jump,rotate,reduced}){
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  const material=new T.MeshBasicMaterial({color:'#f1c580',side:T.DoubleSide,transparent:true,opacity:.87,depthWrite:false});
  const ring=new T.Mesh(new T.RingGeometry(.48,.60,40),material);ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
  const echo=ring.clone(),arrivalRing=ring.clone();scene.add(echo,arrivalRing);
  let down=null,mode=false,effect=0,lastPointer=null;
  function pick(e){
    const rect=canvas.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObject(architecture.group,true).find(h=>!(h.object.material?.transparent && h.object.material?.depthWrite===false));
    if(!hit)return {};
    const owner=hit.object.userData.owners?.[hit.instanceId] || hit.object.userData.building;
    if(owner)return {owner};
    if(!mode || !hit.face || hit.face.normal.y<.65)return {};
    return {point:landing(hit.point.x,hit.point.z,hit.point.y,occupants())};
  }
  function target(e){
    ring.visible=false;
    if(paused()||!mode||down?.drag)return;
    const p=pick(e).point;if(p){ring.position.set(p.x,p.y+.05,p.z);ring.visible=true;}
  }
  function travel(p,face){
    if(!p||paused())return false;
    const result=landing(p.x,p.z,p.y,occupants());if(!result)return false;
    echo.position.copy(actor.root.position);echo.position.y+=.05;effect=reduced?0:.28;
    arrivalRing.position.set(result.x,result.y+.065,result.z);
    jump(result,face);ring.visible=false;return true;
  }
  function clear(){down=null;lastPointer=null;ring.visible=false;}
  canvas.addEventListener('pointerdown',e=>{
    if(paused()||e.button!==0)return;
    down={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,drag:false};
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    lastPointer=e;
    if(down?.id===e.pointerId){
      if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.drag=true;
      if(down.drag&&!paused())rotate(-(e.clientX-down.last)*.007);
      down.last=e.clientX;
    }
    target(e);
  },{signal});
  canvas.addEventListener('pointerup',e=>{
    if(down?.id!==e.pointerId)return;
    const click=!down.drag && Math.hypot(e.clientX-down.x,e.clientY-down.y)<=6;
    clear();if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(!click||paused())return;
    const {owner,point}=pick(e);
    if(owner==='central'){interact('central');return;}
    if(point)travel(point);
  },{signal});
  for(const event of ['pointercancel','lostpointercapture','pointerleave','blur'])canvas.addEventListener(event,clear,{signal});
  return {
    mode(value){mode=value;clear();},
    go(id,angle){
      const anchor=arrival(id);if(!anchor)return false;
      // Service attendants may pause on a doorstep. Keep alternate arrivals on its own frontage.
      for(const offset of [0,1.15,-1.15,1.95,-1.95]){
        const x=anchor.x+offset*Math.cos(angle),z=anchor.z-offset*Math.sin(angle);
        if(travel(landing(x,z,groundHeight(x,z)),angle))return true;
      }
      return false;
    },
    update(dt,moved){
      if(moved && lastPointer && mode)target(lastPointer);
      echo.visible=arrivalRing.visible=effect>0;
      if(effect>0){effect-=dt;echo.scale.setScalar(1.8-Math.max(0,effect)*2.7);arrivalRing.scale.setScalar(1.1+Math.max(0,effect)*3);}
    }
  };
}
