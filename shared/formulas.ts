// Even entries are prose, odd entries are the TeX inside $…$. Empty prose
// between adjacent formulas keeps the same ordering in the checker and reader.
export function inlineParts(text: string) {
  return text.split(/\$([^$]+)\$/g);
}
