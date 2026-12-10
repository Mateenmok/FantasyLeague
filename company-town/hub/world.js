import * as T from '../studio/vendor/three.js';
import { loadPatches, disposeModelResources } from '../studio/model.js';
import { createPlayer } from './player.js';
import { halfSize, step } from './walking-area.js';
import { damp, move, newMotion } from './locomotion.js';

function walkingFloor() {
  // Faint seams give the eye a reference for travel speed. The square is a single surface.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const ctx = tile.getContext('2d');
  ctx.fillStyle = '#494451';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#423e49';
  ctx.fillRect(0, 0, 128, 2);
  ctx.fillRect(0, 0, 2, 128);
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(8, 8);
  const floor = new T.Mesh(new T.PlaneGeometry(2 * halfSize, 2 * halfSize),
    new T.MeshStandardMaterial({map, roughness:1}));
  floor.rotation.x = -Math.PI / 2;
  return floor;
}

export async function startWorld({canvas, appearance, signal, paused, onLost}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(52,1,.12,155);
  const keys=new Set(), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desired = new T.Vector3(), look = new T.Vector3();
  const anchor = new T.Vector3(), lead = new T.Vector2(), motion = newMotion();
  let frame=0,observer=null,closed=false;
  function close() {
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);observer?.disconnect();keys.clear();
    disposeModelResources(scene);renderer.dispose();renderer.forceContextLoss();
  }
  try {
    await loadPatches();
    if(signal.aborted){close();return;}
    const actor=createPlayer(appearance);
    actor.root.position.set(0,0,0);
    const keyLight=new T.DirectionalLight(0xffebd6,2.2);
    keyLight.position.set(-3,5,4);
    scene.add(walkingFloor(),actor.root,new T.HemisphereLight(0xfff4fa,0xaca0b8,1.5),keyLight);
    signal.addEventListener('abort',close,{once:true});
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(!closed)onLost();},{signal});
    const controls=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    function keydown(event) {
      if(paused()||document.activeElement!==canvas||event.ctrlKey||event.metaKey||event.altKey) return;
      if(controls.includes(event.code)){event.preventDefault();keys.add(event.code);}
    }
    canvas.addEventListener('keydown',keydown,{signal});
    window.addEventListener('keyup',event=>keys.delete(event.code),{signal});
    function releaseControls(){keys.clear();motion.vx=motion.vz=0;}
    for(const target of [canvas,window])target.addEventListener('blur',releaseControls,{signal});
    document.addEventListener('visibilitychange',releaseControls,{signal});

    let yaw=0,down=null;
    canvas.addEventListener('pointerdown',e=>{
      if(paused()||e.button!==0)return;
      down={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,drag:false};
      canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    },{signal});
    canvas.addEventListener('pointermove',e=>{
      if(down?.id!==e.pointerId)return;
      if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.drag=true;
      if(down.drag&&!paused())yaw-=(e.clientX-down.last)*.007;
      down.last=e.clientX;
    },{signal});
    for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave','blur'])
      canvas.addEventListener(event,()=>{down=null;},{signal});

    function size(){
      const {width,height}=canvas.getBoundingClientRect();
      if(!width||!height)return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();
    }
    observer=new ResizeObserver(size);observer.observe(canvas);size();
    let last=performance.now(),elapsed=0,first=true;
    function draw(now) {
      frame=requestAnimationFrame(draw);
      if(document.hidden||paused()){last=now;keys.clear();return;}
      const dt=Math.min((now-last)/1000,.12);last=now;elapsed+=dt;
      const dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const dz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      const pos=actor.root.position;
      const slices=Math.max(1,Math.ceil(dt*60));
      for(let i=0;i<slices;i++)move(motion,pos,dx*Math.cos(yaw)+dz*Math.sin(yaw),dz*Math.cos(yaw)-dx*Math.sin(yaw),dt/slices,step);
      actor.pose(elapsed,motion,reduced);
      if(first)anchor.copy(pos);
      anchor.lerp(pos,-Math.expm1(-9*dt));
      lead.x=damp(lead.x,reduced?0:motion.vx*.19,4.5,dt);
      lead.y=damp(lead.y,reduced?0:motion.vz*.16,4.5,dt);
      // The existing follow camera on level ground with an unobstructed view.
      desired.set(T.MathUtils.clamp(anchor.x+lead.x+Math.sin(yaw)*14.3,-halfSize-14,halfSize+14),
        anchor.y+8.55,Math.min(halfSize+13,anchor.z+Math.cos(yaw)*14.3));
      if(first)camera.position.copy(desired);
      else camera.position.lerp(desired,-Math.expm1(-14*dt));
      look.set(anchor.x+lead.x-Math.sin(yaw)*3.5,anchor.y+1.62+.65,anchor.z-Math.cos(yaw)*3.5+lead.y);
      camera.lookAt(look);first=false;
      renderer.render(scene,camera);
    }
    canvas.focus({preventScroll:true});draw(performance.now());
  }catch(error){close();throw error;}
}
