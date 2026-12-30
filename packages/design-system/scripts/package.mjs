import { access, cp, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const out = "dist/kit";
const pkg = JSON.parse(await readFile("package.json", "utf8"));

// Include only assets and modules that still exist in the source tree.
const assets = [
  "styles.css",
  "patterns.css",
  "prose.css",
  "foundations.css",
  "motion/styles.css",
  "tailwind.css",
  "fonts.css",
  "fonts/*.woff2",
  "fonts/*-OFL.txt",
];
const files = [...assets];
for (const file of await readdir("src", { recursive: true })) {
  if (!/\.tsx?$/.test(file) || /\.test\.|test-setup|\.d\.ts$/.test(file))
    continue;
  const stem = file.replaceAll("\\", "/").replace(/\.tsx?$/, "");
  files.push(stem + ".js", stem + ".d.ts");
}
for (const path of [
  ...assets.filter((file) => file.endsWith(".css")),
  "fonts",
]) {
  await cp(join("src", path), join(out, path), { recursive: true });
}
await cp("README.md", join(out, "README.md"));

const entries = {};
for (const [key, source] of Object.entries(pkg.exports)) {
  const built = source.replace(/^\.\/src\//, "./").replace(/\.ts$/, ".js");
  await access(join(out, built));
  if (built.endsWith(".js")) {
    await access(join(out, built.replace(/\.js$/, ".d.ts")));
  }
  entries[key] = built;
}
const manifest = {
  name: pkg.name,
  version: pkg.version,
  description: pkg.description,
  private: true,
  type: "module",
  sideEffects: pkg.sideEffects,
  files: files.sort(),
  main: entries["."],
  types: "./index.d.ts",
  exports: entries,
  dependencies: pkg.dependencies,
  peerDependencies: pkg.peerDependencies,
};
await writeFile(
  join(out, "package.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
