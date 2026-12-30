import process from "node:process";
import { URL } from "node:url";
import { readFile, writeFile } from "node:fs/promises";
import { tokenStylesheet } from "../src/tokens.ts";

const target = new URL("../src/foundations.css", import.meta.url);
const result = tokenStylesheet();

// Keep the checked-in sheet consumable without Node or Tailwind.
if (process.argv.includes("--check")) {
  if ((await readFile(target, "utf8")) !== result) {
    throw new Error(
      "Run pnpm --filter @app/design-system tokens to refresh foundations.css",
    );
  }
} else {
  await writeFile(target, result);
}
