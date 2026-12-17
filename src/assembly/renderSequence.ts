import film from "./assets/motion-parts.webp";
import depth from "./assets/motion-depth.webp";

export type Frame = { t: number; width: number; fine: boolean; image?: ImageData };
export type Request = Frame | { film: Blob; depth: Blob };
type Result = { t: number; image: ImageData } | "preview" | "ready" | "error";

// The endpoint photos are sharper, but an <img> can keep displaying the old
// photo while its replacement loads. Until decode succeeds the worker owns
// the entire range, including the two endpoints.
export function renderSequence(
  canvas: HTMLCanvasElement, poster: HTMLImageElement,
  paint: (still: boolean, opacity: number) => void,
) {
  let worker: Worker | undefined;
  const downloads = new AbortController();
  let available = false, full = false;
  let busy = false, failed = false, disposed = false;
  let motionWidth = 0, detailWidth = 0;
  let target = 0, timer = 0, startupTimer = 0, resting = false;
  let images: string[], reduced = false;
  let photo = -1, decoded = false, revision = 0;
  let displayed = 0;
  const spares: (ImageData | undefined)[] = [];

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
    // If a transfer fails mid-scroll, keep the last live frame visible until
    // its static substitute is decoded, just as for the two endpoint photos.
    if (!decoded && available) return;
    displayed = target;
    clearTimeout(timer);
    paint(true, 1);
  }

  function stopWorker() {
    clearTimeout(startupTimer);
    downloads.abort();
    if (worker) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      worker.terminate();
      worker = undefined;
    }
    spares.length = 0;
  }

  function fallback() {
    if (disposed || failed) return;
    stopWorker();
    failed = true;
    selectPhoto(Math.round(target * (images.length - 1)));
    showPhoto();
  }

  function frameWidth() {
    return full ? (resting ? detailWidth : motionWidth) : 640;
  }

  function request() {
    if (!worker || !available || busy || usePhoto()) return;
    const width = frameWidth();
    busy = true;
    // Keep the interactive buffer when a pause requests a larger still.
    const fine = width === detailWidth;
    const slot = fine ? 1 : 0;
    const image = spares[slot]?.width === width ? spares[slot] : undefined;
    spares[slot] = undefined;
    try {
      worker.postMessage({ t: target, width, fine, image }, image ? [image.data.buffer] : []);
    } catch {
      fallback();
    }
  }

  async function read(url: string) {
    const response = await fetch(url, { signal: downloads.signal });
    if (!response.ok) throw new Error("Missing component data");
    return response.blob();
  }

  function start() {
    try {
      const context = canvas.getContext("2d");
      if (!context || typeof OffscreenCanvas === "undefined") return fallback();
      worker = new Worker(new URL("./partRenderer.ts", import.meta.url), { type: "module" });
      worker.onerror = fallback;
      worker.onmessageerror = fallback;
      startupTimer = window.setTimeout(fallback, 20_000);
      worker.onmessage = ({ data }: MessageEvent<Result>) => {
        if (disposed || failed) return;
        if (data === "error") return fallback();
        if (data === "preview" || data === "ready") {
          available = true;
          full = data === "ready";
          if (full) clearTimeout(startupTimer);
          return request();
        }
        busy = false;
        const width = frameWidth();
        spares[data.image.width === detailWidth ? 1 : 0] = data.image;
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
      // Start both transfers alongside the worker download. Blobs can be
      // shared across threads without reading pixels on the main thread.
      Promise.all([read(film), read(depth)]).then(([film, depth]) => {
        if (!disposed) worker?.postMessage({ film, depth });
      }).catch(fallback);
    } catch {
      fallback();
    }
  }

  return {
    size(cssWidth: number, photos: string[]) {
      images = photos;
      // Match display pixels during motion. Reserve supersampling for stills.
      const pixels = Math.round(cssWidth * window.devicePixelRatio);
      motionWidth = Math.min(960, Math.max(720, pixels));
      detailWidth = Math.min(1920, Math.max(1536, pixels));
    },
    draw(t: number, reduceMotion: boolean) {
      if (disposed) return;
      clearTimeout(timer);
      reduced = reduceMotion;
      target = t;
      if (!reduced && !worker && !failed) start();
      if (reduced || failed) selectPhoto(Math.round(t * (images.length - 1)));
      else if (t < .35 || t > .65 || (photo !== 0 && photo !== images.length - 1)) {
        selectPhoto(t > .5 ? images.length - 1 : 0);
      }
      if (usePhoto()) return showPhoto();
      resting = false;
      request();
      timer = window.setTimeout(() => {
        resting = true;
        if (full) request();
      }, 100);
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
      stopWorker();
    },
  };
}
