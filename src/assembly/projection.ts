import atlas from "./assets/projection.json";

// The model is orthographic. A rigid translation only shifts the part's screen
// coordinates and adds a constant to its depth. The camera follows the same
// projected bounds and two easing curves used by scripts/assembly/model.py.
export const aspect = 768 / 496;
const { density, parts } = atlas;
export const unitsPerPixel = 1 / density;
const smooth = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};

export function createProjection() {
  const poses = parts.map(({rect, ...part}) => ({
    ...part, rect, width: rect[2] / density, height: rect[3] / density,
    x: 0, y: 0, z: 0,
  }));
  const padding = 5 / density;
  return (t: number) => {
    const radial = smooth((t - .53) / .45);
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    for (const p of poses) {
      const axial = smooth((t - p.begin) / (p.end - p.begin));
      p.x = p.center[0] + p.move[0]*axial + p.spread[0]*radial;
      p.y = p.center[1] + p.move[1]*axial + p.spread[1]*radial;
      p.z = p.move[2]*axial + p.spread[2]*radial;
      left = Math.min(left, p.x - p.width/2 + padding);
      right = Math.max(right, p.x + p.width/2 - padding);
      bottom = Math.min(bottom, p.y - p.height/2 + padding);
      top = Math.max(top, p.y + p.height/2 - padding);
    }
    const scale = (1.045 + .03*smooth(t)) * Math.max(right - left, (top - bottom)*aspect);
    // Clip space, with +Y up. Leave units along the camera axis unchanged.
    for (const p of poses) {
      p.x = (2*p.x - left - right)/scale;
      p.y = (2*p.y - top - bottom)*aspect/scale;
    }
    return { poses, scale };
  };
}
