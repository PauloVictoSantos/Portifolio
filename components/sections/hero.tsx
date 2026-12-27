"use client";

import Image from "next/image";
import { SITE } from "@/content/site";
import { useLang } from "@/lib/i18n";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Sprite } from "@/components/ui/sprite";
import { toast } from "@/components/ui/toaster";
import { IconArrow, IconDown } from "@/components/ui/icons";

export function Hero() {
  const { t } = useLang();
  const reduced = useReducedMotion();

  const onCv = (e: React.MouseEvent) => {
    if (!SITE.cvUrl) {
      e.preventDefault();
      toast(t("cv.missing"));
    }
  };

  return (
    <section className="hero" id="inicio" aria-label={t("nav.home")}>
      <div className="hero__glow" aria-hidden="true" />
      <div className="hero__word-wrap">
        <div className="hero__word">
          <h1 className="hero__word-in">PORTFÓLIO</h1>
          <p
            className="hero__t hero__t2"
            dangerouslySetInnerHTML={{ __html: t("hero.t2") }}
          />
          <p
            className="hero__t hero__t3"
            dangerouslySetInnerHTML={{ __html: t("hero.t3") }}
          />
        </div>
      </div>
      <figure className="hero__portrait">
        <div className="hero__portrait-in">
          <Image
            src="/portrait.webp"
            alt=""
            width={1672}
            height={941}
            priority
            sizes="(max-width: 767px) 100vw, 60vw"
          />
        </div>
      </figure>
      <div className="hero__ground" aria-hidden="true">
        {reduced ? (
          <div className="walker" style={{ transform: "translateX(32px)" }}>
            <Sprite />
          </div>
        ) : null}
      </div>
      <p className="hero__t hero__t1">{t("hero.t1")}</p>
      <div className="hero__bl">
        <nav className="pf-socials" aria-label="Redes sociais">
          {SITE.socials.map((s) => (
            <a
              key={s.label}
              className="pf-social"
              href={s.href}
              aria-label={s.label}
              target={s.href.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
            >
              {s.mono}
            </a>
          ))}
        </nav>
        <a
          className="pf-btn pf-btn--secondary"
          href={SITE.cvUrl || "#"}
          download={SITE.cvUrl ? true : undefined}
          onClick={onCv}
        >
          <IconDown /> CV
        </a>
        <a className="pf-btn pf-btn--primary" href="#contato">
          <span>{t("cta.talk")}</span> <IconArrow />
        </a>
      </div>
    </section>
  );
}
