import * as T from '../studio/vendor/three.js';
import { lights, loadPatches, disposeModelResources } from '../studio/model.js';
import { buildDistrict } from './scenery.js';
import { createPlayer } from './player.js';
import { bounds, clearSight, quayCamera, nearestDoor, step } from './plaza.js';

import { travelControls } from './travel.js';
import { damp, move, newMotion } from './locomotion.js';

function release(scene, renderer) {
  scene.background?.dispose?.();disposeModelResources(scene);renderer.dispose();renderer.forceContextLoss();
}
export async function startWorld({canvas,appearance,corporation,signal,prompt,interact,paused,onMove,onLost,getMatchup,onReady,initial,savePosition}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  const scene=new T.Scene();scene.fog=new T.Fog('#826675',33,172);
  const camera=new T.PerspectiveCamera(52,1,.12,155);
  const keys=new Set(), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focus = new T.Vector3(), desired = new T.Vector3(), look = new T.Vector3();
  const anchor = new T.Vector3(), lead = new T.Vector2(), motion = newMotion();
  let frame=0,observer=null,closed=false;
  function close() {
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);observer?.disconnect();keys.clear();release(scene,renderer);
  }
  try {
    const loading=await Promise.allSettled([loadPatches(),buildDistrict(scene,corporation)]);
    const failed=loading.find(result=>result.status==='rejected');
    if(failed)throw failed.reason;
    if(signal.aborted){close();return;}
    const architecture=loading[1].value;
    const actor=createPlayer(appearance);actor.root.position.set(0,0,4.6);scene.add(actor.root);lights(scene);
    if(initial){actor.root.position.set(initial.x,initial.y,initial.z);actor.root.position.level=initial.level;}
    let yaw=0, snap=true,settle=0,occupied=[],pendingMove=true;
    const travel=travelControls({canvas,scene,camera,architecture,actor,signal,paused,interact,reduced,
      occupants:()=>occupied,rotate:amount=>{yaw+=amount;},jump:(p,face)=>{
        actor.root.position.set(p.x,p.y,p.z);actor.root.position.level=p.level;
        Object.assign(motion,newMotion());if(Number.isFinite(face))motion.facing=face;
        keys.clear();anchor.copy(actor.root.position);lead.set(0,0);snap=true;settle=reduced?0:.68;pendingMove=true;
      }});
    onReady(travel);
    signal.addEventListener('abort',close,{once:true});
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(!closed)onLost();},{signal});
    const controls=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    function keydown(event) {
      if(paused()||document.activeElement!==canvas||event.ctrlKey||event.metaKey||event.altKey) return;
      if(controls.includes(event.code)){event.preventDefault();keys.add(event.code);}
      if(event.code==='KeyE'&&!event.repeat){event.preventDefault();const lot=nearestDoor(actor.root.position.x,actor.root.position.z);if(lot)interact(lot.id);}
    }
    canvas.addEventListener('keydown',keydown,{signal});
    window.addEventListener('keyup',event=>keys.delete(event.code),{signal});
    function releaseControls(){keys.clear();motion.vx=motion.vz=0;}
    for(const target of [canvas,window])target.addEventListener('blur',releaseControls,{signal});
    document.addEventListener('visibilitychange',releaseControls,{signal});
    canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}),{signal});
    function size(){
      const {width,height}=canvas.getBoundingClientRect();
      if(!width||!height)return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();
    }
    observer=new ResizeObserver(size);observer.observe(canvas);size();
    let last=performance.now(), doorId, elapsed=0, first=true;
    function draw(now) {
      frame=requestAnimationFrame(draw);
      if(document.hidden||paused()){last=now;keys.clear();return;}
      const dt=Math.min((now-last)/1000,.12);last=now;elapsed+=dt;
      const dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const dz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      const pos = actor.root.position, oldX = pos.x, oldZ = pos.z;
      // Keep acceleration and planted steps consistent on slower rendering frames.
      const slices = Math.max(1, Math.ceil(dt * 60));
      for (let i=0;i<slices;i++) move(motion, pos, dx*Math.cos(yaw)+dz*Math.sin(yaw), dz*Math.cos(yaw)-dx*Math.sin(yaw), dt/slices, step);
      actor.pose(elapsed, motion, reduced);
      if (first || snap) anchor.copy(pos);
      anchor.lerp(pos, -Math.expm1(-9 * dt));
      lead.x = damp(lead.x, reduced ? 0 : motion.vx * .19, 4.5, dt);
      lead.y = damp(lead.y, reduced ? 0 : motion.vz * .16, 4.5, dt);
      focus.set(pos.x, pos.y + 1.65, pos.z);
      const overlook = quayCamera(anchor.x,anchor.z);
      desired.set(T.MathUtils.clamp(anchor.x + lead.x + Math.sin(yaw)*(14.3-5*overlook), -bounds.x-14, bounds.x+14),
        anchor.y + 8.55 + 4.5*overlook, Math.min(bounds.south + 13, anchor.z + Math.cos(yaw)*(14.3 - 5*overlook)));
      desired.y+=settle;settle=damp(settle,0,10,dt);
      const clearance = clearSight(focus, desired);
      // Rise toward a steeper view when a facade is between the camera and the GM.
      desired.x = focus.x + (desired.x - focus.x) * clearance;
      desired.z = focus.z + (desired.z - focus.z) * clearance;
      desired.y += (1 - clearance) * 2.8;
      desired.lerpVectors(focus, desired, clearSight(focus, desired));
      if (first || snap) camera.position.copy(desired);
      else camera.position.lerp(desired, -Math.expm1(-14 * dt));
      camera.position.lerpVectors(focus, camera.position, clearSight(focus, camera.position));
      look.set(anchor.x + lead.x - Math.sin(yaw)*3.5*clearance, anchor.y + 1.62 + .65 * clearance,
        anchor.z - Math.cos(yaw)*3.5 * clearance + lead.y);
      camera.lookAt(look);
      const moved=first || pendingMove || pos.x!==oldX || pos.z!==oldZ;
      if(moved){onMove(pos.x,pos.z);savePosition(pos);}
      occupied=architecture.activity(elapsed,reduced,pos);
      travel.update(dt,moved);first=false;snap=false;pendingMove=false;
      const door=nearestDoor(pos.x,pos.z);if(door?.id!==doorId){doorId=door?.id;prompt(door);}
      architecture.updateBroadcast(getMatchup());
      renderer.render(scene,camera);
    }
    canvas.focus({preventScroll:true});draw(performance.now());
  } catch(error){close();throw error;}
}
