// The player and the rendered floor share one footprint, with the original avatar clearance.
export const halfSize = 8;
const limit = halfSize - .65;
export function groundHeight() { return 0; }

export function step(position, dx, dz) {
  position.x = Math.max(-limit, Math.min(limit, position.x + dx));
  position.z = Math.max(-limit, Math.min(limit, position.z + dz));
  position.y = groundHeight();
}
