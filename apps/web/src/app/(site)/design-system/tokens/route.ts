import { seojingTokens, tokenStylesheet } from "@app/design-system/tokens";

export function GET(request: Request) {
  const css = new URL(request.url).searchParams.get("format") === "css";
  return new Response(
    css ? tokenStylesheet() : JSON.stringify(seojingTokens, null, 2) + "\n",
    {
      headers: {
        "Content-Type":
          (css ? "text/css" : "application/json") + "; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="' +
          (css ? "paper.css" : "paper-tokens.json") +
          '"',
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
