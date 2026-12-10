import * as T from '../studio/vendor/three.js';
import { makeBody, makeHead, shadow } from '../studio/model.js';
import { footstep, walkSpeed } from './locomotion.js';
import { groundHeight } from './walking-area.js';

export function createPlayer(appearance) {
  const root = new T.Group(), model = new T.Group();
  const body = makeBody(appearance), head = makeHead(appearance), shade = shadow();
  const { torso, feet, shins, arms } = body.userData;
  model.add(body, head);
  root.add(shade, model);
  return {
    root,
    pose(time, motion, reduced) {
      const floor=(x,z)=>groundHeight(x,z,root.position.level);
      const { phase, blend, facing, turn } = motion;
      model.rotation.y = facing;
      const sway = Math.sin(phase * Math.PI * 2) * blend;
      const bounce = (.5 - .5 * Math.cos(phase * Math.PI * 4)) * blend;
      const breath = reduced ? 0 : Math.sin(time * 2.1) * .012 * (1 - blend);
      const bodyMotion = reduced ? .4 : 1;
      const sin = Math.sin(facing), cos = Math.cos(facing);
      for (const [i, foot] of feet.entries()) {
        const sample = footstep((phase + i * .5) % 1);
        const z = sample.z * blend;
        const footX = root.position.x + cos * foot.position.x + sin * z;
        const footZ = root.position.z - sin * foot.position.x + cos * z;
        foot.position.set(foot.position.x, sample.lift * blend + floor(footX, footZ) - root.position.y, z);
        const grade = (floor(footX + .05, footZ) - floor(footX - .05, footZ)) / .1;
        const longitudinal=(floor(footX,footZ+.05)-floor(footX,footZ-.05))/.1;
        const toeHeading = facing + foot.rotation.y;
        foot.rotation.order = 'YXZ';
        foot.rotation.x = sample.pitch * blend - Math.atan(grade * Math.sin(toeHeading) + longitudinal * Math.cos(toeHeading));
        foot.rotation.z = Math.atan(grade * Math.cos(toeHeading) - longitudinal * Math.sin(toeHeading));
        // The existing trouser cuff bridges the fixed hip and the travelling boot.
        const shin = shins[i];
        shin.position.y = .523 + foot.position.y * .48;
        shin.position.z = z * .5;
        shin.rotation.x = -.85 * Math.atan2(z, .56);
        // The arm points down from the shoulder, so positive pitch swings the hand back.
        arms[i].rotation.x = z * .71;
      }
      torso.position.set(-sway * .045, breath + bounce * .057 * bodyMotion, 0);
      torso.rotation.set(.045 * Math.min(1, motion.speed / walkSpeed) * blend, sway * .074, -sway * .035);
      head.position.set(torso.position.x * .78, 2.3 + torso.position.y * .9, torso.rotation.x * .54);
      head.rotation.set(-bounce * .019 * bodyMotion, sway * .023 + turn * .009, -sway * .022 * bodyMotion);
      head.userData.blink(!reduced && time % 4.8 > 4.65);
      // Ground shadow follows the grade independently of the animated skeleton.
      const grade = (floor(root.position.x + .1, root.position.z) - floor(root.position.x - .1, root.position.z)) / .2;
      const longitudinal=(floor(root.position.x,root.position.z+.1)-floor(root.position.x,root.position.z-.1))/.2;
      shade.rotation.set(-Math.PI / 2-Math.atan(longitudinal), -Math.atan(grade), 0, 'XYZ');
    }
  };
}
