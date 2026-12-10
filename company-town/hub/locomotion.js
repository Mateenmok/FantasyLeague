// Distances are in plaza units. One cycle covers two alternating steps.
export const walkSpeed = 4.45;
export const strideLength = 2.32;
const contact = .54;
const tau = 2 * Math.PI;
export const damp = (from, to, rate, dt) => from + (to - from) * -Math.expm1(-rate * dt);

export function newMotion() {
  return { vx: 0, vz: 0, speed: 0, phase: .25, blend: 0, facing: 0, turn: 0 };
}

export function move(motion, position, inputX, inputZ, dt, step) {
  if (dt <= 0) return;
  const length = Math.hypot(inputX, inputZ);
  const targetX = inputX / Math.max(1, length) * walkSpeed;
  const targetZ = inputZ / Math.max(1, length) * walkSpeed;
  const diffX = targetX - motion.vx, diffZ = targetZ - motion.vz;
  const reversing = targetX * motion.vx + targetZ * motion.vz < 0;
  const acceleration = length === 0 ? 31 : reversing ? 40 : 25;
  const fraction = Math.min(1, acceleration * dt / (Math.hypot(diffX, diffZ) || 1));
  const oldX = position.x, oldZ = position.z, oldY = position.y;
  const vx = motion.vx + diffX * fraction, vz = motion.vz + diffZ * fraction;
  const dx = (motion.vx + vx) * .5 * dt, dz = (motion.vz + vz) * .5 * dt;
  step(position, dx, dz);
  const actualX = position.x - oldX, actualZ = position.z - oldZ;
  motion.vx = Math.abs(actualX - dx) > .00001 ? 0 : vx;
  motion.vz = Math.abs(actualZ - dz) > .00001 ? 0 : vz;
  const distance = Math.hypot(actualX, actualZ, position.y - oldY);
  motion.speed = distance / dt;
  motion.phase = (motion.phase + distance / strideLength) % 1;
  motion.blend = damp(motion.blend, Math.min(1, motion.speed / 1.35), length ? 23 : 14, dt);
  if (motion.blend < .0001 && !length) motion.blend = 0;
  let turn = 0;
  if (motion.speed > .08) {
    const angle = Math.atan2(actualX, actualZ) - motion.facing;
    const shortest = Math.atan2(Math.sin(angle), Math.cos(angle));
    turn = Math.max(-15 * dt, Math.min(15 * dt, damp(0, shortest, 16, dt)));
    motion.facing += turn;
  }
  motion.turn = damp(motion.turn, turn / dt, 9, dt);
}

export function footstep(phase) {
  const reach = strideLength * contact / 2;
  if (phase < contact) return { z: reach - strideLength * phase, lift: 0, pitch: 0 };
  const t = (phase - contact) / (1 - contact);
  const arch = Math.sin(Math.PI * t);
  // Match the planted foot's backwards velocity at toe-off and heel strike.
  const progress = t * t * (3 - 2 * t);
  const tangent = -strideLength * (1 - contact) * t * (1 - t) * (1 - 2 * t);
  return { z: -reach + 2 * reach * progress + tangent,
    lift: .245 * arch * arch, pitch: .24 * Math.sin(tau * t) * arch };
}
