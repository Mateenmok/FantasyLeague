import * as T from '../studio/vendor/three.js';
import { lights, loadPatches, disposeModelResources } from '../studio/model.js';
import { buildDistrict } from './scenery.js';
import { createPlayer } from './player.js';
import { clearSight, nearestDoor, step } from './plaza.js';

function release(scene, renderer) {
  disposeModelResources(scene);renderer.dispose();renderer.forceContextLoss();
}
export async function startWorld({canvas,appearance,corporation,signal,prompt,interact,paused,onMove,onLost,getMatchup}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  const scene=new T.Scene();scene.fog=new T.FogExp2('#684e61',.014);
  const camera=new T.PerspectiveCamera(52,1,.12,96);
  const keys=new Set(), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focus=new T.Vector3(),desired=new T.Vector3(),look=new T.Vector3();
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
    for(const target of [canvas,window])target.addEventListener('blur',()=>keys.clear(),{signal});
    document.addEventListener('visibilitychange',()=>keys.clear(),{signal});
    canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}),{signal});
    function size(){
      const {width,height}=canvas.getBoundingClientRect();
      if(!width||!height)return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();
    }
    observer=new ResizeObserver(size);observer.observe(canvas);size();
    let last=0, doorId, elapsed=0, first=true;
    function draw(now) {
      frame=requestAnimationFrame(draw);
      if(document.hidden||paused()){last=now;keys.clear();return;}
      if(now-last<1000/60-1)return;
      const dt=Math.min((now-last)/1000,.05);last=now;elapsed+=dt;
      let dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      let dz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      const length=Math.hypot(dx,dz);if(length){dx/=length;dz/=length;}
      const pos=actor.root.position;step(pos,dx*dt*5.8,dz*dt*5.8);
      actor.pose(elapsed,dt,dx,dz,reduced);
      focus.set(pos.x,1.8,pos.z);desired.set(pos.x*.73,8.35,pos.z+14.6);
      const clearance=clearSight(focus,desired);
      desired.lerpVectors(focus,desired,clearance);
      if(first) camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-11*dt));
      camera.position.lerpVectors(focus,camera.position,clearSight(focus,camera.position));
      look.set(pos.x*(1-.09*clearance),1.8+.6*clearance,pos.z-3.8*clearance);camera.lookAt(look);
      if(first||length)onMove(pos.x,pos.z);
      first=false;
      const door=nearestDoor(pos.x,pos.z);if(door?.id!==doorId){doorId=door?.id;prompt(door);}
      architecture.updateBroadcast(getMatchup());
      renderer.render(scene,camera);
    }
    canvas.focus({preventScroll:true});draw(performance.now());
  } catch(error){close();throw error;}
}
