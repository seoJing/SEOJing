import { Cursor } from "@/features/resume/components/Cursor";
import { Footer } from "@/features/resume/components/Footer";
import { Header } from "@/features/resume/components/Header";
import { IntroCurtain } from "@/features/resume/components/IntroCurtain";
import { PageTransitionProvider } from "@/features/resume/components/PageTransition";
import { ScrollRail } from "@/features/resume/components/ScrollRail";
import { SmoothScroll } from "@/features/resume/components/SmoothScroll";
import "./resume.css";
import "@app/design-system/motion/styles.css";

export default function ResumeLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="resume-site">
      <PageTransitionProvider>
        <SmoothScroll />
        <Cursor />
        <IntroCurtain />
        <Header />
        <main id="doc-wrap" className="relative w-full">
          {children}
        </main>
        <Footer />
        <ScrollRail />
      </PageTransitionProvider>
    </div>
  );
}
