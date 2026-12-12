import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";

async function files(root: string) {
  const paths = new Set<string>();
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    const name = relative(root, join(entry.parentPath, entry.name)).split(sep).join("/");
    if (entry.isDirectory()) continue;
    if (!entry.isFile()) throw new Error("站点存在非常规文件 " + name);
    paths.add(name);
  }
  return paths;
}

const courseFile = /^(catalog\.json|chapters\/[a-z0-9-]+\.json|assets\/[a-z0-9-]+\/[a-z0-9-]+\.(svg|png|jpe?g|webp|avif))$/;
const appFile = /^(index\.html|assets\/[\w.-]+\.(css|js|svg|webp|avif|png|jpe?g|woff2?|ttf)|assets\/noto-sc-OFL-[\w-]+\.txt)$/;

// Vite copies the public directory outside Rollup's module graph. Check both
// sources after writing so the uploader never receives leftovers from another build.
export async function verifySite(out: string, generated: string, bundle: string[]) {
  const actual = await files(out);
  const expected = await files(generated);
  if (!expected.has("catalog.json") || !bundle.includes("index.html")) {
    throw new Error("站点缺少 index.html 或 catalog.json");
  }
  for (const name of bundle) {
    if (!appFile.test(name) || !actual.delete(name)) throw new Error("网页资源异常 " + name);
  }
  for (const name of expected) {
    if (!courseFile.test(name) || !actual.delete(name)) throw new Error("课程文件异常 " + name);
    const [source, copy] = await Promise.all([readFile(join(generated, name)), readFile(join(out, name))]);
    if (!source.equals(copy)) throw new Error("站点与生成课程不一致 " + name);
  }
  if (actual.size) throw new Error("站点存在未登记文件 " + [...actual].join(", "));
}
