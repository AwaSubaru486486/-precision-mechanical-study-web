import film from "./assets/motion-parts.webp";
import depth from "./assets/motion-depth.webp";

export type Frame = { t: number; width: number; fine: boolean; image?: ImageData };
export type Request = Frame | { film: string; depth: string };
type Result = { t: number; image: ImageData } | "ready" | "error";

// The endpoint photos are sharper, but an <img> can keep displaying the old
// photo while its replacement loads. Until decode succeeds the worker owns
// the entire range, including the two endpoints.
export function renderSequence(
  canvas: HTMLCanvasElement, poster: HTMLImageElement,
  paint: (still: boolean, opacity: number) => void,
) {
  let worker: Worker | undefined;
  let busy = false, failed = false, disposed = false;
  let motionWidth = 0, detailWidth = 0;
  let width = 0, target = 0, timer = 0;
  let images: string[], reduced = false;
  let photo = -1, decoded = false, revision = 0;
  let displayed = 0;
  let spare: ImageData | undefined;

  function selectPhoto(index: number) {
    const src = images[index];
    if (photo === index && poster.getAttribute("src") === src) return;
    photo = index;
    const id = ++revision;
    if (poster.getAttribute("src") !== src) poster.src = src;
    decoded = false;
    poster.decode().then(() => {
      if (disposed || revision !== id) return;
      decoded = true;
      if (usePhoto()) showPhoto();
    }).catch(() => {
      // A new src cancels the previous decode. A genuinely missing endpoint
      // stays on the live canvas, never on the opposite photo.
    });
  }

  function usePhoto() {
    return reduced || failed || (decoded && (target === 0 || target === 1));
  }

  function showPhoto() {
    displayed = target;
    clearTimeout(timer);
    paint(true, 1);
  }

  function fallback() {
    if (disposed) return;
    worker?.terminate();
    worker = undefined;
    failed = true;
    selectPhoto(Math.round(target * (images.length - 1)));
    showPhoto();
  }

  function request() {
    if (!worker || busy || usePhoto()) return;
    busy = true;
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
        if (disposed) return;
        busy = false;
        if (data === "error") return fallback();
        if (data === "ready") return request();
        spare = data.image;
        if (usePhoto()) return;
        // Only present frames still on the path to the latest scroll position.
        // A reply from before a reversal must never pull the model back.
        const relevant = (data.t - displayed) * (data.t - target) <= 0;
        if (data.image.width === width && relevant) {
          if (canvas.width !== width) {
            canvas.width = width;
            canvas.height = data.image.height;
          }
          context.putImageData(data.image, 0, 0);
          displayed = data.t;
          const gap = photo === 0 ? displayed : 1 - displayed;
          paint(false, decoded ? Math.max(0, 1 - gap / .04) : 0);
        }
        if (data.t !== target || data.image.width !== width) request();
      };
      worker.postMessage({ film: new URL(film, document.baseURI).href, depth: new URL(depth, document.baseURI).href });
    } catch {
      fallback();
    }
  }

  return {
    size(cssWidth: number, photos: string[]) {
      images = photos;
      const pixels = Math.round(cssWidth * Math.max(1.16, window.devicePixelRatio));
      motionWidth = Math.min(960, Math.max(864, pixels));
      detailWidth = Math.min(1920, Math.max(1536, pixels));
    },
    draw(t: number, reduceMotion: boolean) {
      clearTimeout(timer);
      reduced = reduceMotion;
      target = t;
      if (!reduced && !worker && !failed) start();
      if (reduced || failed) selectPhoto(Math.round(t * (images.length - 1)));
      else if (t < .35 || t > .65 || (photo !== 0 && photo !== images.length - 1)) selectPhoto(t > .5 ? images.length - 1 : 0);
      if (usePhoto()) return showPhoto();
      width = motionWidth;
      request();
      timer = window.setTimeout(() => {
        width = detailWidth;
        request();
      }, 100);
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
      worker?.terminate();
    },
  };
}
