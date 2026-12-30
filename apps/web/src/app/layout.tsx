import type { Metadata } from "vinext/shims/metadata";
import { ThemeProvider, ThemeScript } from "@app/ui/theme";
import "@app/design-system/styles.css";
import "@app/design-system/fonts.css";
import "@app/design-system/motion/styles.css";
import "./globals.css";
import { buildSiteMetadata } from "@/shared/seo/metadata";
import { JsonLd, websiteJsonLd } from "@/shared/seo/json-ld";

export const metadata: Metadata = buildSiteMetadata();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <ThemeScript />
        <JsonLd data={websiteJsonLd()} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
