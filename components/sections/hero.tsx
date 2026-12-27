"use client";

import { useEffect } from "react";
import Image from "next/image";
import { SITE } from "@/content/site";
import { useLang } from "@/lib/i18n";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Sprite } from "@/components/ui/sprite";
import { IconArrow, IconDown } from "@/components/ui/icons";
import { BRAND_ICONS } from "@/components/ui/brand-icons";
import { btn } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const NOTE =
  "absolute max-w-60 animate-hero-fade text-[13px]/4.5 font-medium text-ink-muted [&_b]:font-bold [&_b]:text-ink";

export function Hero() {
  const { t } = useLang();
  const reduced = useReducedMotion();

  // a aba também acompanha o idioma escolhido
  useEffect(() => {
    document.title = t("meta.title");
  }, [t]);

  return (
    <section className="relative h-svh max-h-[1100px] min-h-[640px] overflow-hidden max-md:min-h-[600px] short:min-h-[300px]" id="inicio" aria-label={t("nav.home")}>
      <div className="pointer-events-none absolute -bottom-[10%] left-1/2 z-0 aspect-square w-[min(70vw,760px)] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--accent-glow),transparent)] opacity-55" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-[46%] z-1 flex -translate-y-1/2 justify-center max-lg:top-[37%] short:top-[54%]">
        <div className="relative">
          <h1 className="hero__word-in pr-[.05em] text-[length:clamp(56px,16.4vw,300px)]/[.8] font-black tracking-[-.055em] whitespace-nowrap text-ink uppercase short:text-[length:min(16.4vw,26svh)]">
            <span className="sr-only">
              {SITE.author}, {t("hero.role")}:{" "}
            </span>
            {t("hero.word")}
          </h1>
          <p
            className={cn(NOTE, "bottom-[calc(100%+16px)] left-[.2em] whitespace-nowrap max-md:w-[46vw] max-md:whitespace-normal short:w-[18vw] short:whitespace-normal")}
            dangerouslySetInnerHTML={{ __html: t("hero.t2") }}
          />
          <p
            className={cn(NOTE, "right-[.2em] bottom-[calc(100%+16px)] text-right whitespace-nowrap")}
            dangerouslySetInnerHTML={{ __html: t("hero.t3") }}
          />
        </div>
      </div>
      <figure className="pointer-events-none absolute bottom-0 left-1/2 z-3 aspect-[1344/756] h-[88%] -translate-x-[60%] max-lg:h-[62%] short:h-[78%]">
        <div className="relative h-full">
          <Image
            src="/paulo-hero.webp"
            alt=""
            width={1344}
            height={756}
            loading="eager"
            fetchPriority="high"
            sizes="(max-width: 767px) 100vw, 60vw"
            className="size-full object-contain object-bottom"
          />
        </div>
      </figure>
      <div className="hero__ground absolute inset-x-0 bottom-3 z-4" aria-hidden="true">
        {reduced ? (
          <div className="walker" style={{ transform: "translateX(32px)" }}>
            <Sprite />
          </div>
        ) : null}
      </div>
      <p className={cn(
          NOTE,
          "bottom-[120px] left-8 z-4 before:mb-3 before:block before:h-0.5 before:w-8 before:bg-accent-ink",
          "max-md:inset-x-4 max-md:bottom-[156px] max-md:w-auto max-md:max-w-none max-md:rounded-md max-md:bg-glass max-md:p-3 max-md:backdrop-blur-sm max-md:before:hidden",
          "short:hidden",
        )}>{t("hero.t1")}</p>
      <div className="hero__bl absolute bottom-8 left-8 z-5 flex animate-hero-up flex-wrap items-center gap-3 max-md:inset-x-4 max-md:gap-2 short:bottom-4">
        <nav className="flex gap-2 max-md:w-full short:w-auto" aria-label={t("hero.social")}>
          {SITE.socials.map((s) => {
            const Icon = BRAND_ICONS[s.icon];
            return (
              <a
                key={s.label}
                className="pf-social block size-11 overflow-hidden rounded-full bg-bg text-ink transition-[scale,box-shadow] duration-(--dur-fast) ease-standard hover:scale-108 hover:shadow-halo"
                href={s.href}
                aria-label={s.label}
                target={s.href.startsWith("mailto:") ? undefined : "_blank"}
                rel="noopener noreferrer"
              >
                <Icon />
              </a>
            );
          })}
        </nav>
        {SITE.cvUrl ? (
          <a
            className={btn("secondary")}
            href={SITE.cvUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconDown /> CV
          </a>
        ) : null}
        <a className={btn("primary")} href="#contato">
          <span>{t("cta.talk")}</span> <IconArrow />
        </a>
      </div>
    </section>
  );
}
