"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLang, type I18nKey, type Lang } from "@/lib/i18n";
import { setMascotHidden, useMascotHidden } from "@/lib/mascot-visibility";
import { SITE } from "@/content/site";
import { IconMascot, IconMenu, IconMoon, IconSun } from "@/components/ui/icons";
import { btn } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

/* tema como "external store": o atributo data-theme no <html> é a fonte da verdade */
function subscribeTheme(onChange: () => void): () => void {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}
const isDark = () => document.documentElement.getAttribute("data-theme") !== "light";

const LINKS: Array<{ href: string; key: I18nKey }> = [
  { href: "#inicio", key: "nav.home" },
  { href: "#sobre", key: "nav.about" },
  { href: "#work", key: "nav.work" },
  { href: "#experiencia", key: "nav.xp" },
  { href: "#projetos", key: "nav.projects" },
  { href: "#skills", key: "nav.skills" },
  { href: "#contato", key: "nav.contact" },
];

const LANG_BTN =
  "h-7.5 min-w-[38px] cursor-pointer rounded-full px-2 text-xs/none font-bold tracking-[.08em] text-ink-muted transition-colors duration-(--dur-fast) ease-standard hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg";

function ThemeToggle() {
  const { t } = useLang();
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => true);

  const toggle = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("pf-theme", next);
    } catch {
      /* armazenamento indisponível */
    }
  };

  return (
    <button
      className="relative h-9 w-16 cursor-pointer rounded-full border border-border-strong bg-surface-2 text-ink-muted max-nav:w-14"
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t("theme")}
      onClick={toggle}
    >
      <IconMoon className="absolute top-2 left-2" />
      <IconSun className="absolute top-2 right-2" />
      <span
        className={cn(
          "absolute top-[3px] left-[3px] size-7 rounded-full bg-ink transition-[translate] duration-(--dur-base) ease-spring",
          !dark && "translate-x-7 max-nav:translate-x-5",
        )}
      />
    </button>
  );
}

/** Um botão só: ícone no menu largo, linha com texto no menu do celular. */
function MascotToggle() {
  const { t } = useLang();
  const hidden = useMascotHidden();
  const name = t(hidden ? "mascot.show" : "mascot.hide");
  return (
    <button
      id="mascotToggle"
      type="button"
      title={name}
      className="flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors duration-(--dur-fast) ease-standard hover:bg-surface-2 hover:text-ink max-nav:h-auto max-nav:w-full max-nav:justify-start max-nav:gap-3 max-nav:px-4 max-nav:py-3 max-nav:text-base/5 max-nav:font-medium"
      onClick={() => setMascotHidden(!hidden)}
    >
      <IconMascot off={hidden} />
      <span className="nav:sr-only">{name}</span>
    </button>
  );
}

export function Navbar() {
  const { t, lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#inicio");

  useEffect(() => {
    const sections = document.querySelectorAll("main section[id]");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(`#${e.target.id}`);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  const pickLang = (next: Lang) => setLang(next);

  return (
    <header className="fixed inset-x-4 top-4 z-(--z-nav) grid h-15 grid-cols-[1fr_auto_1fr] items-center rounded-full border border-border bg-glass px-2 backdrop-blur-lg backdrop-saturate-140 max-nav:inset-x-2 max-nav:top-2 max-nav:h-14 max-nav:grid-cols-[1fr_auto]" id="nav">
      <a className="flex min-h-11 items-center gap-2 justify-self-start pl-3 text-[15px]/none font-black tracking-[-.02em] whitespace-nowrap text-ink" href="#inicio">
        {SITE.author}
      </a>
      {/* display:contents mantém a <ul> como filha direta do grid do header */}
      <nav aria-label={t("menu")} className="contents">
        <ul className={cn(
            "flex gap-1 max-nav:absolute max-nav:inset-x-0 max-nav:top-[calc(100%+8px)] max-nav:flex-col max-nav:rounded-lg max-nav:border max-nav:border-border max-nav:bg-surface-1 max-nav:p-2 max-nav:shadow-raised",
            !open && "max-nav:hidden",
          )} id="navMenu">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                className={cn(
                  "block rounded-full px-4 py-2 text-sm font-medium text-ink-muted transition-colors duration-(--dur-fast) ease-standard hover:bg-surface-2 hover:text-ink max-nav:py-3 max-nav:text-base/5",
                  active === link.href &&
                    "text-ink after:mt-0.5 after:block after:h-0.5 after:rounded-[2px] after:bg-accent-ink",
                )}
                href={link.href}
                aria-current={active === link.href || undefined}
                onClick={() => setOpen(false)}
              >
                {t(link.key)}
              </a>
            </li>
          ))}
          <li className="max-nav:border-t max-nav:border-border max-nav:pt-1">
            <MascotToggle />
          </li>
        </ul>
      </nav>
      <div className="flex items-center gap-2 justify-self-end">
        <div className="inline-flex gap-0.5 rounded-full border border-border-strong p-[3px]" role="group" aria-label="Idioma / Language">
          <button type="button" className={LANG_BTN} aria-pressed={lang === "pt"} onClick={() => pickLang("pt")}>
            PT
          </button>
          <button type="button" className={LANG_BTN} aria-pressed={lang === "en"} onClick={() => pickLang("en")}>
            EN
          </button>
        </div>
        <ThemeToggle />
        <button
          className={btn("ghost", "icon", "hidden max-nav:inline-flex")}
          type="button"
          aria-expanded={open}
          aria-controls="navMenu"
          aria-label={t("menu")}
          onClick={() => setOpen((o) => !o)}
        >
          <IconMenu />
        </button>
      </div>
    </header>
  );
}
