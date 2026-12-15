import type { Metadata } from "vinext/shims/metadata";
import { Geist_Mono } from "next/font/google";
import { QueryProvider } from "./providers/query-provider";
import { ThemeProvider, ThemeScript } from "@app/ui";
import "./globals.css";
import { buildSiteMetadata } from "@/shared/seo/metadata";
import { JsonLd, websiteJsonLd } from "@/shared/seo/json-ld";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
      <body className={geistMono.variable}>
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
