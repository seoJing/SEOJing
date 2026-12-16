import { Cases } from "@/features/resume/components/sections/Cases";
import { Hero } from "@/features/resume/components/sections/Hero";
import { Profile } from "@/features/resume/components/sections/Profile";
import { Projects } from "@/features/resume/components/sections/Projects";
import { fmt, profile, projects, ui } from "@/features/resume/content/site";
import { absoluteUrl } from "@/shared/config/site";
import { JsonLd } from "@/shared/seo/json-ld";
import { buildResumeMetadata } from "@/shared/seo/metadata";

export const metadata = buildResumeMetadata(
  fmt(ui.meta.title, { name: profile.name }),
  fmt(ui.meta.description, { name: profile.name }),
  "/",
);

export default function Home() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: absoluteUrl("/"),
          mainEntity: {
            "@type": "Person",
            "@id": absoluteUrl("/#person"),
            name: profile.name,
            alternateName: profile.nameEn,
            jobTitle: "프론트엔드 개발자",
            url: absoluteUrl("/"),
            description: profile.intro,
            sameAs: profile.socials
              .filter(({ label }) => label !== "Notion")
              .map(({ href }) => href),
            subjectOf: projects.map(({ id, title }) => ({
              "@type": "WebPage",
              name: title,
              url: absoluteUrl(`/projects/${id}`),
            })),
          },
        }}
      />
      <Hero />
      <div id="contents" className="flow-root" suppressHydrationWarning>
        <div className="resume-content-width overflow-x-clip">
          <Profile />
          <Projects />
          <Cases />
        </div>
      </div>
    </>
  );
}
