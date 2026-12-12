import finalPose from "./assets/planetary-8.webp";

// Decode nearby sheets off the scroll path. The canvas only copies the selected tile.
const assets = import.meta.glob<string>("./assets/motion-*.webp", { eager: true, import: "default" });
const urls = Object.keys(assets).sort().map(key => assets[key]);

export function renderSequence(canvas: HTMLCanvasElement, refresh: () => void) {
  const context = canvas.getContext("2d");
  const ready = new Map<number, HTMLImageElement>();
  const loading = new Set<number>();
  const failed = new Set<number>();
  let active = true, current = 0, painted = -1;
  let endPoster: HTMLImageElement | undefined;
  async function prepare(index: number) {
    if (loading.size >= 2 || !urls[index] || ready.has(index) || loading.has(index) || failed.has(index)) return;
    loading.add(index);
    const image = new Image();
    image.decoding = "async";
    image.src = urls[index];
    try {
      await image.decode();
      if (active && Math.abs(current - index) <= 1) {
        ready.set(index, image);
        if (index === current) refresh();
      }
    } catch { failed.add(index); }
    finally {
      loading.delete(index);
      if (active && !ready.has(current) && !failed.has(current)) void prepare(current);
    }
  }
  return {
    draw(frame: number) {
      if (!context) return false;
      if (frame >= 52 && !endPoster) {
        endPoster = new Image();
        endPoster.src = finalPose;
      }
      if (frame === 64) return false;
      current = Math.floor(frame / 8);
      for (const key of ready.keys()) if (Math.abs(current - key) > 1) ready.delete(key);
      const tile = frame % 8;
      void prepare(current);
      if (tile >= 3) void prepare(current + 1);
      else if (current > 0) void prepare(current - 1);
      const sheet = ready.get(current);
      if (!sheet) return false;
      if (painted !== frame) {
        const { width, height } = canvas;
        context.clearRect(0, 0, width, height);
        context.drawImage(sheet, (tile % 4) * width, Math.floor(tile / 4) * height,
          width, height, 0, 0, width, height);
        painted = frame;
      }
      // Rest on the high-resolution poster without delaying preparation of the first sheet.
      return frame !== 0;
    },
    dispose() { active = false; ready.clear(); },
  };
}
