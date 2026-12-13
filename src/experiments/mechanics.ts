// Simply supported beam, vertical point load only, neglect self-weight.
// Callers validate 0 ≤ x ≤ L and L > 0. Round only for display.
export const exampleBeam = { spanMeters: 6, loadNewtons: 120, loadPositionMeters: 2 };

export function beamReactions(
  { spanMeters, loadNewtons }: { spanMeters: number; loadNewtons: number },
  positionMeters: number,
) {
  const fraction = positionMeters / spanMeters;
  const right = loadNewtons * fraction;
  return { fraction, right, left: loadNewtons - right };
}

// Angle measured counterclockwise from the positive x axis.
export function direction(degrees: number) {
  const radians = degrees * Math.PI / 180;
  const clean = (n: number) => Math.abs(n) < 1e-12 ? 0 : n;
  return { x: clean(Math.cos(radians)), y: clean(Math.sin(radians)) };
}

// The incline experiment uses a 100 N block and a static coefficient of 0.30.
export function inclineForces(degrees: number) {
  const { x, y } = direction(degrees);
  const demand = 100 * y;
  const limit = 30 * x;
  return { demand, limit, safe: demand <= limit };
}
