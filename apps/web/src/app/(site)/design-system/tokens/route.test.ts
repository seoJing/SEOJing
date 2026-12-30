import { expect, it } from "vitest";
import { seojingTokens, tokenStylesheet } from "@app/design-system/tokens";
import { GET } from "./route";

it("exports only the shared Paper design tokens as JSON", async () => {
  const response = GET(new Request("https://seojing.com/design-system/tokens"));
  expect(response.headers.get("content-disposition")).toContain(
    "paper-tokens.json",
  );
  expect(await response.json()).toEqual(seojingTokens);
});

it("offers the same theme sheet as the checked-in CSS", async () => {
  const response = GET(
    new Request("https://seojing.com/design-system/tokens?format=css"),
  );
  expect(response.headers.get("content-type")).toContain("text/css");
  const result = await response.text();
  expect(result).toEqual(tokenStylesheet());
  expect(result).toContain(
    "--sj-color-primary: " + seojingTokens.darkColors.primary,
  );
  expect(result).toContain(
    "--sj-reading-measure: " + seojingTokens.reading.measure,
  );
});
