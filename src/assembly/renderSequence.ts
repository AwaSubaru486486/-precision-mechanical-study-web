import film from "./assets/motion-parts.webp";
import depth from "./assets/motion-depth.webp";

export type Frame = { t: number; width: number; fine: boolean; image?: ImageData };
export type Request = Frame | { film: string; depth: string };
type Result = { t: number; image: ImageData } | "ready" | "error";

// Keep one frame in flight. On reversal the next frame follows the latest
// scroll position, never a backlog of stale wheel or touch events.
export function renderSequence(canvas: HTMLCanvasElement, paint: (t: number, poster: boolean) => void) {
  let worker: Worker | undefined;
  let busy = false, failed = false;
  let motionWidth = 0, detailWidth = 0;
  let width = 0, target = 0, timer = 0;
  let spare: ImageData | undefined;

  function fallback() {
    worker?.terminate();
    worker = undefined;
    failed = true;
    paint(target, true);
  }

  function request() {
    if (!worker || busy || target === 0 || target === 1) return;
    busy = true;
    // Hand the same pixel buffer back and forth without copying or allocating
    // multiple megabytes per frame during a continuous scroll.
    const image = spare?.width === width ? spare : undefined;
    worker.postMessage({ t: target, width, fine: width === detailWidth, image }, image ? [image.data.buffer] : []);
    spare = undefined;
  }

  function start() {
    try {
      const context = canvas.getContext("2d");
      if (!context || typeof OffscreenCanvas === "undefined") return fallback();
      worker = new Worker(new URL("./partRenderer.ts", import.meta.url), { type: "module" });
      busy = true;
      worker.onerror = fallback;
      worker.onmessage = ({ data }: MessageEvent<Result>) => {
        busy = false;
        if (data === "error") return fallback();
        if (data === "ready") return request();
        if (target > 0 && target < 1 && data.image.width === width) {
          if (canvas.width !== width) {
            canvas.width = width;
            canvas.height = data.image.height;
          }
          context.putImageData(data.image, 0, 0);
          paint(data.t, false);
        }
        spare = data.image;
        if (data.t !== target || data.image.width !== width) request();
      };
      worker.postMessage({ film: new URL(film, document.baseURI).href, depth: new URL(depth, document.baseURI).href });
    } catch {
      fallback();
    }
  }

  return {
    size(cssWidth: number) {
      const pixels = Math.round(cssWidth * Math.max(1.16, window.devicePixelRatio));
      motionWidth = Math.min(960, Math.max(864, pixels));
      detailWidth = Math.min(1920, Math.max(1536, pixels));
    },
    draw(t: number, reduced: boolean) {
      clearTimeout(timer);
      target = t;
      if (!reduced && !worker && !failed) start();
      if (failed || reduced || t === 0 || t === 1) return paint(t, true);
      width = motionWidth;
      request();
      // Resolve even a partial disassembly at inspection quality once at rest.
      timer = window.setTimeout(() => {
        width = detailWidth;
        request();
      }, 75);
    },
    dispose() {
      clearTimeout(timer);
      worker?.terminate();
    },
  };
}
