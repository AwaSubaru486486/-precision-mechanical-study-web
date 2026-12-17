// Both banks share the cover camera. Change the light angle in place,
// never slide a reflection across the metal.
const images = import.meta.glob<string>("./assets/light-*.webp", { eager: true, import: "default" });
export const banks = ["face", "shell"] as const;
export const reflections = banks.flatMap(bank => [0, 1, 2].map(angle => ({
  bank, angle, src: images[`./assets/light-${bank}-${angle}.webp`],
})));
