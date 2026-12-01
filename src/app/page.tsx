import { Builder } from "@/components/Builder";
import { HeroesSection, ProgramsSection } from "@/components/Catalog";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { PartyProvider } from "@/components/PartyProvider";
import { Faq, Footer, Gallery, Occasions, PartyBar, Steps } from "@/components/Sections";

export default function Home() {
  return (
    <PartyProvider>
      <a className="skip-link" href="#heroes">
        Перейти к героям
      </a>
      <Header />
      <main>
        <Hero />
        <Occasions />
        <HeroesSection />
        <ProgramsSection />
        <Steps />
        <Gallery />
        <Builder />
        <Faq />
      </main>
      <Footer />
      <PartyBar />
    </PartyProvider>
  );
}
