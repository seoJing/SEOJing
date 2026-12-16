import { expect, it } from "vitest";
import { hash01 } from "./pixel-font";

it.each([
  [0, 0],
  [17, 1],
  [255, 2],
])("keeps the low 32 bits when mixing cell %i and salt %i", (index, salt) => {
  const seed = BigInt.asUintN(
    32,
    (BigInt(index) + 1n) * 374761393n + BigInt(salt) * 668265263n,
  );
  const mixed = BigInt.asUintN(32, (seed ^ (seed >> 13n)) * 1274126177n);
  expect(hash01(index, salt)).toBe(Number(mixed ^ (mixed >> 16n)) / 4294967296);
});
