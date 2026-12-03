import { fileURLToPath } from "node:url";
import { buildCourse } from "./course/build.ts";

const option = process.argv[2];
if (process.argv.length > 3 || (option !== undefined && option !== "--sample")) {
  console.error("Usage: node scripts/build-course.ts [--sample]");
  process.exitCode = 1;
} else {
  const sample = option === "--sample";
  const source = sample ? "../tests/content/fixtures/sample/" : "../content/";
  const output = sample ? "../generated/sample/" : "../generated/course/";
  try {
    const catalog = await buildCourse(
      fileURLToPath(new URL(source, import.meta.url)),
      fileURLToPath(new URL(output, import.meta.url)),
    );
    console.log(`Generated ${catalog.chapters.length} chapter(s) in ${output.replace("../", "")}`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
