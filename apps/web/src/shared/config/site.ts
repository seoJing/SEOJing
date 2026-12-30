export const siteConfig = {
  name: "SEOJing",
  title: "SEOJing",
  description:
    "프론트엔드 개발자 서진규의 이력서와 기술 블로그입니다. 직접 운영하는 서비스에서 만난 문제와 해결 과정을 기록합니다.",
  origin: "https://seojing.com",
  locale: "ko_KR",
  language: "ko",
  author: {
    name: "서진규",
    url: "https://seojing.com",
  },
  logoPath: "/logo.png",
  rssPath: "/rss.xml",
  sitemapPath: "/sitemap.xml",
  llmsPath: "/llms.txt",
} as const;

export function absoluteUrl(path: string = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteConfig.origin}${normalizedPath}`;
}

export function blogUrl(slug: string | string[]): string {
  const parts = Array.isArray(slug) ? slug : slug.split("/");
  return absoluteUrl(`/blog/${parts.filter(Boolean).join("/")}`);
}
