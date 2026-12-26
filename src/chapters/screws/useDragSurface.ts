import { useEffect, useRef } from "react";

// A fast drag can start browser inertia and consume the next tap, even
// with pointer capture. Cancel only the gesture owned by the drawing.
export function useDragSurface<T extends SVGElement>(mode: "chart" | "wheel") {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let start: Touch | undefined;
    function begin(e: TouchEvent) {
      start = e.touches.length === 1 ? e.touches[0] : undefined;
    }
    function move(e: TouchEvent) {
      if (!start || !e.cancelable || e.touches.length !== 1) return;
      const { clientX, clientY } = e.touches[0];
      if (mode === "wheel" || Math.abs(clientX-start.clientX) > Math.abs(clientY-start.clientY)) {
        e.preventDefault();
      }
    }
    node.addEventListener("touchstart", begin, { passive: true });
    node.addEventListener("touchmove", move, { passive: false });
    return () => {
      node.removeEventListener("touchstart", begin);
      node.removeEventListener("touchmove", move);
    };
  }, [mode]);
  return ref;
}
