import { Suspense } from "react";
import type { Metadata } from "next";
import { SITE } from "@/content/site";
import { Navbar } from "@/components/navbar";
import { MascotLoader } from "@/components/mascot/mascot-loader";
import { Hero } from "@/components/sections/hero";
import { About } from "@/components/sections/about";
import { Work } from "@/components/sections/work";
import { Experience } from "@/components/sections/experience";
import { Projects } from "@/components/sections/projects";
import { Skills } from "@/components/sections/skills";
import { Contact } from "@/components/sections/contact";
import { SiteFooter } from "@/components/sections/site-footer";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: SITE.author,
  jobTitle: "Desenvolvedor Full Stack Júnior",
  description: SITE.description,
  url: SITE.url,
  image: `${SITE.url}/opengraph-image.png`,
  address: { "@type": "PostalAddress", addressLocality: "Manaus", addressRegion: "AM", addressCountry: "BR" },
  sameAs: SITE.socials.filter((s) => s.href.startsWith("https://")).map((s) => s.href),
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON).replace(/</g, "\\u003c") }}
      />
      <Navbar />
      <main id="conteudo">
        <Hero />
        {/* cada Suspense vira uma tarefa separada: a página responde enquanto o resto é ativado */}
        <Suspense>
          <About />
        </Suspense>
        <Suspense>
          <Work />
        </Suspense>
        <Suspense>
          <Experience />
        </Suspense>
        <Suspense>
          <Projects />
        </Suspense>
        <Suspense>
          <Skills />
        </Suspense>
        <Suspense>
          <Contact />
        </Suspense>
      </main>
      <SiteFooter />
      <MascotLoader />
    </>
  );
}
