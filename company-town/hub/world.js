import * as T from '../studio/vendor/three.js';
import { lights, loadPatches, disposeModelResources } from '../studio/model.js';
import { buildDistrict } from './scenery.js';
import { createPlayer } from './player.js';
import { bounds, clearSight, quayCamera, nearestDoor, step } from './plaza.js';

import { damp, move, newMotion } from './locomotion.js';

function release(scene, renderer) {
  disposeModelResources(scene);renderer.dispose();renderer.forceContextLoss();
}
export async function startWorld({canvas,appearance,corporation,signal,prompt,interact,paused,onMove,onLost,getMatchup}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  const scene=new T.Scene();scene.fog=new T.FogExp2('#684e61',.014);
  const camera=new T.PerspectiveCamera(52,1,.12,96);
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
      for (let i=0;i<slices;i++) move(motion, pos, dx, dz, dt/slices, step);
      actor.pose(elapsed, motion, reduced);
      if (first) anchor.copy(pos);
      anchor.lerp(pos, -Math.expm1(-9 * dt));
      lead.x = damp(lead.x, reduced ? 0 : motion.vx * .19, 4.5, dt);
      lead.y = damp(lead.y, reduced ? 0 : motion.vz * .16, 4.5, dt);
      focus.set(pos.x, pos.y + 1.65, pos.z);
      const overlook = quayCamera(anchor.x,anchor.z);
      desired.set(T.MathUtils.clamp(anchor.x + lead.x, -bounds.x, bounds.x),
        anchor.y + 8.55 + 4.5*overlook, Math.min(bounds.south + 13, anchor.z + 14.3 - 5*overlook));
      const clearance = clearSight(focus, desired);
      // Rise toward a steeper view when a facade is between the camera and the GM.
      desired.x = focus.x + (desired.x - focus.x) * clearance;
      desired.z = focus.z + (desired.z - focus.z) * clearance;
      desired.y += (1 - clearance) * 2.8;
      desired.lerpVectors(focus, desired, clearSight(focus, desired));
      if (first) camera.position.copy(desired);
      else camera.position.lerp(desired, -Math.expm1(-14 * dt));
      camera.position.lerpVectors(focus, camera.position, clearSight(focus, camera.position));
      look.set(anchor.x + lead.x, anchor.y + 1.62 + .65 * clearance,
        anchor.z - 3.5 * clearance + lead.y);
      camera.lookAt(look);
      if (first || pos.x !== oldX || pos.z !== oldZ) onMove(pos.x,pos.z);
      first=false;
      const door=nearestDoor(pos.x,pos.z);if(door?.id!==doorId){doorId=door?.id;prompt(door);}
      architecture.updateBroadcast(getMatchup());
      renderer.render(scene,camera);
    }
    canvas.focus({preventScroll:true});draw(performance.now());
  } catch(error){close();throw error;}
}
