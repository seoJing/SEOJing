import Footer from "@/widgets/footer/Footer";
import Header from "@/widgets/header/Header";

// The blog list and catch-all detail route already live in this group (#72).
export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <div className="sticky top-0 z-30 w-full border-b border-foreground/5 bg-background/80 px-4 backdrop-blur-sm sm:px-8 dark:bg-[#0a0a0a]/80">
        <div className="mx-auto">
          <Header />
        </div>
      </div>
      <main className="mx-auto mt-6 w-full max-w-5xl px-4 sm:mt-8 sm:px-6 lg:mt-10 lg:px-8">
        {children}
      </main>
      <Footer />
    </>
  );
}
