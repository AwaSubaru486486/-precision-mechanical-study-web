import { aspect, createProjection, unitsPerPixel } from "./projection";
import type { Frame, Request } from "./renderSequence";
import startup from "./assets/startup.webp?inline";

async function decode(blob: Blob) {
  return createImageBitmap(blob, { colorSpaceConversion: "none" });
}

// Interpolate two byte pairs at a time. Transparent texels have no color of
// their own. Extend their neighbour's RGB so bright edges don't get a black rim.
function mix(a: number, b: number, f: number) {
  if (!a) return (b & 0xffffff) | (((b >>> 24)*f >>> 8) << 24);
  if (!b) return (a & 0xffffff) | (((a >>> 24)*(256-f) >>> 8) << 24);
  const mask = 0xff00ff;
  const rb = ((a & mask)*(256-f) + (b & mask)*f) >>> 8;
  const ga = ((a >>> 8) & mask)*(256-f) + ((b >>> 8) & mask)*f;
  return (rb & mask) | (ga & 0xff00ff00);
}

// Give an early scroll a chance to render between full-atlas readbacks.
const yieldToFrames = () => new Promise<void>(resolve => setTimeout(resolve, 0));

async function prepare(film: ImageBitmap, depth?: ImageBitmap) {
  const {width, height} = film;
  let source: OffscreenCanvas | undefined;
  try {
    source = new OffscreenCanvas(width, height);
    const plate = source.getContext("2d", {willReadFrequently:true});
    if (!plate) throw new Error("Missing atlas context");
    plate.globalCompositeOperation = "copy";
    const z = new Uint8Array(width*height);
    if (depth) {
      plate.drawImage(depth, 0, 0);
      const rgba = plate.getImageData(0,0,width,height).data;
      for (let i=0;i<z.length;i++) z[i] = rgba[4*i];
      await yieldToFrames();
    }
    const scales: Uint32Array[] = [];
    for (const k of depth ? [1,2,4] : [1]) {
      const w = width/k, h = Math.ceil(height/k);
      plate.drawImage(film, 0, 0, w, height/k);
      const pixels = new Uint32Array(plate.getImageData(0,0,w,h).data.buffer);
      if (!depth) {
        // The boot atlas stores depth in its alpha channel.
        for (let i=0; i<pixels.length; i++) {
          z[i] = pixels[i] >>> 24;
          if (z[i]) pixels[i] |= 0xff000000;
        }
      }
      scales.push(pixels);
      if (k < 4 && depth) await yieldToFrames();
    }
    return createRenderer(width, z, scales, depth ? 0 : 2);
  } finally {
    film.close();
    depth?.close();
    if (source) source.width = source.height = 0;
  }
}

function createRenderer(width: number, z: Uint8Array, scales: Uint32Array[], shift: number) {
  const projection = createProjection();
  // A rigid translation never changes a part's silhouette in the atlas.
  // Cache its occupied columns per row so the inner loop skips empty margins.
  const bounds = projection(0).poses.map(({rect: [sx, sy, sw, sh]}) => {
    const rows = new Uint16Array(2*sh);
    for (let y=0; y<sh; y++) {
      const row = ((sy+y) >> shift)*width;
      let begin = 0, end = sw;
      while (begin < end && !z[row + ((sx+begin) >> shift)]) begin++;
      while (end > begin && !z[row + ((sx+end-1) >> shift)]) end--;
      rows[2*y] = begin;
      rows[2*y+1] = end;
    }
    return rows;
  });
  const buffers = [new Uint16Array(0), new Uint16Array(0)];
  return ({ t, width: w, fine, image }: Frame) => {
    const h = Math.round(w / aspect);
    const frame = image ?? new ImageData(w, h);
    const pixels = new Uint32Array(frame.data.buffer);
    if (image) pixels.fill(0);
    const slot = fine ? 1 : 0;
    if (buffers[slot].length !== w*h) buffers[slot] = new Uint16Array(w*h);
    else buffers[slot].fill(0);
    const buffer = buffers[slot];
    const { poses, scale } = projection(t);
    const ratio = w*unitsPerPixel/scale;
    const lod = shift || Math.max(0, Math.min(2, Math.floor(.2-Math.log2(ratio))));
    const colors = scales[lod-shift];
    const stride = width >> (lod-shift);
    const shade = 1 - Math.min(1, t/.48);
    const texel = 1 / (1 << lod);
    const step = 1 / ratio;
    for (let index=0; index<poses.length; index++) {
      const p = poses[index];
      const rows = bounds[index];
      const [sx, sy, sw, sh] = p.rect;
      const x0 = (w*(1+p.x) - sw*ratio)/2;
      const y0 = (h*(1-p.y) - sh*ratio)/2;
      const bottom = Math.round(y0 + sh*ratio);
      const dz = Math.round(p.z*32) + 256;
      for (let y = Math.round(y0); y < bottom; y++) {
        const v = sy + (y + .5 - y0)*step;
        const line = 2*((v|0)-sy);
        const left = Math.round(x0 + rows[line]*ratio);
        const right = Math.round(x0 + rows[line+1]*ratio);
        const depthRow = (v >> shift)*width;
        const row = v*texel - .5;
        const sample = (row|0)*stride;
        const fy = (row*256) & 255;
        let u = sx + (left + .5 - x0)*step;
        for (let x = left, i = y*w + left; x < right; x++, i++, u += step) {
          const d = z[depthRow + (u >> shift)];
          if (!d || d + dz < buffer[i]) continue;
          let color = colors[(v >> lod)*stride + (u >> lod)];
          if (fine) {
            const col = u*texel - .5;
            const j = sample + (col|0);
            const fx = (col*256) & 255;
            const a = mix(colors[j], colors[j+1], fx);
            const b = mix(colors[j+stride], colors[j+stride+1], fx);
            color = mix(a, b, fy);
          }
          if ((color >>> 24) < 32) continue;
          buffer[i] = d + dz;
          // The open housing admits more light as the end covers move apart.
          if (shade && d < 166) {
            const light = 256 - Math.min(135, (166-d)*2)*shade | 0;
            const rb = ((color & 0xff00ff)*light >>> 8) & 0xff00ff;
            const g = ((color & 0xff00)*light >>> 8) & 0xff00;
            color = (color & 0xff000000) | rb | g;
          }
          pixels[i] = color;
        }
      }
    }
    return frame;
  };
}

let render: ReturnType<typeof createRenderer> | undefined;

// The boot atlas travels with this worker, so it needs no network round trip.
// If the full maps win the race, never downgrade a live renderer.
async function bootstrap() {
  const blob = await (await fetch(startup)).blob();
  const preview = await prepare(await decode(blob));
  if (!render) {
    render = preview;
    postMessage("preview");
  }
}
void bootstrap().catch(() => { /* Full maps can run independently. */ });

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  if ("film" in data) {
    const [film, depth] = await Promise.allSettled([decode(data.film), decode(data.depth)]);
    if (film.status === "rejected" || depth.status === "rejected") {
      if (film.status === "fulfilled") film.value.close();
      if (depth.status === "fulfilled") depth.value.close();
      postMessage("error");
      return;
    }
    try {
      render = await prepare(film.value, depth.value);
      postMessage("ready");
    } catch {
      postMessage("error");
    }
  } else if (render) {
    const image = render(data);
    postMessage({ t: data.t, image }, { transfer: [image.data.buffer] });
  }
};
