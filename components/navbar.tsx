"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLang, type I18nKey, type Lang } from "@/lib/i18n";
import { IconMenu, IconMoon, IconSun } from "@/components/ui/icons";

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
  { href: "#projetos", key: "nav.projects" },
  { href: "#skills", key: "nav.skills" },
  { href: "#contato", key: "nav.contact" },
];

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
      className="pf-toggle"
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t("theme")}
      onClick={toggle}
    >
      <IconMoon />
      <IconSun />
      <span className="pf-toggle__knob" />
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
    <header className={`pf-nav${open ? " is-open" : ""}`} id="nav">
      <a className="pf-nav__logo" href="#inicio" aria-label={t("nav.home")}>
        <span className="pf-logo" title="Placeholder do logo">
          LOGO
        </span>
      </a>
      {/* display:contents mantém a <ul> como filha direta do grid do header */}
      <nav aria-label={t("menu")} style={{ display: "contents" }}>
        <ul className="pf-nav__menu" id="navMenu">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                className="pf-nav__link"
                href={link.href}
                aria-current={active === link.href || undefined}
                onClick={() => setOpen(false)}
              >
                {t(link.key)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="pf-nav__actions">
        <div className="pf-lang" role="group" aria-label="Idioma / Language">
          <button type="button" aria-pressed={lang === "pt"} onClick={() => pickLang("pt")}>
            PT
          </button>
          <button type="button" aria-pressed={lang === "en"} onClick={() => pickLang("en")}>
            EN
          </button>
        </div>
        <ThemeToggle />
        <button
          className="pf-btn pf-btn--ghost pf-btn--icon pf-nav__burger"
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
