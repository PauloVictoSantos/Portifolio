"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Reveal } from "@/components/interactions/reveal";
import {
  CompareSlider,
  type CompareSliderHandle,
} from "@/components/interactions/compare-slider";
import { setupSwarm, type SwarmInstance } from "@/components/interactions/swarm-rebuild";
import { SectionHead } from "@/components/sections/section-head";
import { PlutoBlueprint } from "@/components/ui/pluto-blueprint";
import { container, grid12, label, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const CARD =
  "pf-bento__card relative flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-surface-1 p-6 max-lg:col-span-full max-md:rounded-lg max-md:p-4";
const HEAD = "flex items-center justify-between gap-3 self-stretch text-ink-muted";

/* ---------- conteúdo dos mockups (fonte da verdade para o Swarm Rebuild) ---------- */

/** Texto fictício do Nimbus no idioma atual. */
function useMock() {
  const { lang } = useLang();
  return (pt: string, en: string) => (lang === "en" ? en : pt);
}

function MockSite({ variant }: { variant: "wire" | "real" }) {
  const m = useMock();
  const wire = variant === "wire";
  return (
    <div
      className={`ms${wire ? " ms--wire" : ""}`}
      aria-hidden="true"
      {...(wire ? {} : { "data-swarm-src": "" })}
    >
      <header className="ms-nav" data-sw="l">
        <span className="ms-logo" {...(wire ? {} : { "data-logo": "" })}>
          <i data-sw="b" />
          <b data-sw="t">Nimbus</b>
        </span>
        <nav className="ms-links">
          <span data-sw="t">{m("Produto", "Product")}</span>
          <span data-sw="d t">{m("Preços", "Pricing")}</span>
          <span data-sw="d t">Blog</span>
        </nav>
        <span className="ms-btn" data-sw="b t">
          {m("Entrar", "Log in")}
        </span>
      </header>
      <section className="ms-hero">
        <div className="ms-copy">
          <div className="mock-title" data-sw="t g">{m("Seu negócio em um só painel", "Your business in one dashboard")}</div>
          <p data-sw="t">{m("Pedidos, clientes e estoque sincronizados com o app em tempo real.", "Orders, customers and stock in sync with the app in real time.")}</p>
          <span className="ms-btn ms-btn--acc" data-sw="b t">
            {m("Começar grátis", "Start free")}
          </span>
        </div>
        <div className="ms-media" data-sw="b">
          <i style={{ height: "38%" }} />
          <i style={{ height: "62%" }} />
          <i style={{ height: "48%" }} />
          <i className="is-acc" style={{ height: "86%" }} />
          <i style={{ height: "70%" }} />
        </div>
      </section>
      <ul className="ms-cards">
        <li data-sw="b">
          <small data-sw="t">{m("Pedidos", "Orders")}</small>
          <strong data-sw="t">128</strong>
        </li>
        <li data-sw="d">
          <small data-sw="t">{m("Clientes", "Customers")}</small>
          <strong data-sw="t">54</strong>
        </li>
        <li data-sw="d">
          <small data-sw="t">{m("Estoque", "Stock")}</small>
          <strong data-sw="t">312</strong>
        </li>
      </ul>
    </div>
  );
}

function MockPhone() {
  const m = useMock();
  return (
    <div className="mp" data-swarm-src="" aria-hidden="true">
      <header className="mp-top">
        <span className="ms-logo" data-logo="">
          <i data-sw="b" />
          <b data-sw="t">Nimbus</b>
        </span>
        <span className="mp-av" data-sw="b" />
      </header>
      <div className="mock-title" data-sw="t g">{m("Olá, Ana", "Hi, Ana")}</div>
      <p data-sw="t">{m("3 pedidos aguardando", "3 orders waiting")}</p>
      <ul className="mp-list" data-sw="l">
        <li data-sw="b">
          <b data-sw="t">#1042</b>
          <span data-sw="t">{m("Pronto", "Ready")}</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">#1043</b>
          <span data-sw="t">{m("Preparando", "Preparing")}</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">#1044</b>
          <span data-sw="t">{m("Novo", "New")}</span>
        </li>
      </ul>
      <span className="ms-btn ms-btn--acc mp-cta" data-sw="b t">
        {m("Novo pedido", "New order")}
      </span>
    </div>
  );
}

function MockTablet() {
  const m = useMock();
  return (
    <div className="mt" data-swarm-src="" aria-hidden="true">
      <header className="mt-top">
        <span className="ms-logo" data-logo="">
          <i data-sw="b" />
          <b data-sw="t">Nimbus</b>
        </span>
        <span className="ms-btn" data-sw="b t">
          {m("Exportar", "Export")}
        </span>
      </header>
      <div className="mock-title" data-sw="t g">{m("Estoque", "Stock")}</div>
      <p data-sw="t">{m("Atualizado agora · 3 lojas", "Updated now · 3 stores")}</p>
      <div className="mt-kpis">
        <div data-sw="b">
          <small data-sw="t">{m("Itens", "Items")}</small>
          <strong data-sw="t">312</strong>
        </div>
        <div data-sw="d">
          <small data-sw="t">{m("Em falta", "Out of stock")}</small>
          <strong data-sw="t">8</strong>
        </div>
      </div>
      <ul className="mt-list" data-sw="l">
        <li data-sw="b">
          <b data-sw="t">{m("Café 500 g", "Coffee 500 g")}</b>
          <span data-sw="t">42</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">{m("Leite 1 L", "Milk 1 L")}</b>
          <span data-sw="t">18</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">{m("Pão integral", "Whole wheat bread")}</b>
          <span data-sw="t">9</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">{m("Açúcar 1 kg", "Sugar 1 kg")}</b>
          <span data-sw="t">25</span>
        </li>
      </ul>
    </div>
  );
}

/* ---------- seção ---------- */

export function Work() {
  const { t } = useLang();
  const reduced = useReducedMotion();
  const laptopRef = useRef<HTMLDivElement>(null);
  const compareRootRef = useRef<HTMLDivElement | null>(null);
  const compareApiRef = useRef<CompareSliderHandle>(null);
  const phoneScreenRef = useRef<HTMLDivElement>(null);
  const tabletScreenRef = useRef<HTMLDivElement>(null);
  const [ioOpen, setIoOpen] = useState(false);
  const [building, setBuilding] = useState(false);
  const lidOpen = reduced || ioOpen; // com motion reduzido a tampa já abre aberta

  useEffect(() => {
    if (reduced) return;
    const laptop = laptopRef.current;
    const compareRoot = compareRootRef.current;
    const instances: SwarmInstance[] = [];
    let io: IntersectionObserver | null = null;
    let runT = 0;

    const durSlower =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--dur-slower"),
      ) || 900;

    if (compareRoot) {
      const site = setupSwarm(compareRoot, {
        agents: 7,
        cursor: 18,
        ruler: 14,
        badge: 10,
        auto: false,
        onStart: () => {
          setBuilding(true);
          compareApiRef.current?.setPos(0);
        },
        onDone: () => {
          setBuilding(false);
          compareApiRef.current?.tweenTo(50, durSlower / 1000);
        },
      });
      if (site) instances.push(site);

      if (laptop) {
        // a tampa do laptop abre quando ele entra na tela; o Swarm começa depois
        io = new IntersectionObserver(
          (es) => {
            // só começa se a pessoa parar aqui: passando rápido, a animação rodaria fora da tela
            window.clearTimeout(runT);
            if (!es.at(-1)?.isIntersecting) return;
            runT = window.setTimeout(() => {
              io?.disconnect();
              setIoOpen(true);
              runT = window.setTimeout(() => void site?.run(), 1000);
            }, 250);
          },
          { threshold: 0.4 },
        );
        io.observe(laptop);
      }
    }
    if (phoneScreenRef.current) {
      const phone = setupSwarm(phoneScreenRef.current, { agents: 4, cursor: 14, ruler: 10, badge: 8 });
      if (phone) instances.push(phone);
    }
    if (tabletScreenRef.current) {
      const tablet = setupSwarm(tabletScreenRef.current, { agents: 5, cursor: 15, ruler: 11, badge: 9 });
      if (tablet) instances.push(tablet);
    }

    return () => {
      io?.disconnect();
      window.clearTimeout(runT);
      instances.forEach((i) => i.destroy());
    };
  }, [reduced]);

  return (
    <section className={section} id="work">
      <div className={container}>
        <SectionHead eyebrow={t("work.eyebrow")} title={t("work.title")} desc={t("work.desc")} />
        <Reveal>
          <div className={cn(grid12, "gap-6 max-md:gap-4")}>
            <article data-mascot-surface="card" className={cn(CARD, "col-[1/9] justify-between")}>
              <div className={HEAD}>
                <span className={label}>
                  <b className="text-ink">{t("work.site")}</b>
                </span>
                <span className={label}>{t("work.drag")}</span>
              </div>
              <div className="my-auto w-full [perspective:1600px]" ref={laptopRef}>
                <div className={cn(
                    "relative mx-[7%] origin-bottom rounded-t-[14px] rounded-b-sm border border-border-strong bg-surface-3 px-[2.4%] pt-[2.4%] pb-[2.8%] transition-transform duration-1100 ease-out",
                    "before:absolute before:top-[1%] before:left-1/2 before:size-[5px] before:-translate-x-1/2 before:rounded-full before:bg-border-strong",
                    !lidOpen && "[transform:rotateX(-84deg)]",
                  )}>
                  <CompareSlider
                    className={cn("@container aspect-16/10 rounded-[6px] bg-surface-2", building && "is-building")}
                    rootRef={compareRootRef}
                    apiRef={compareApiRef}
                    before={<MockSite variant="wire" />}
                    after={<MockSite variant="real" />}
                    labelBefore={t("work.before")}
                    labelAfter={t("work.after")}
                    ariaLabel={t("work.compare")}
                  />
                </div>
                <div className="relative -mt-px h-3 rounded-t-[2px] rounded-b-xl border border-border-strong bg-[linear-gradient(var(--surface-3),var(--surface-2))] after:absolute after:-top-px after:left-[43%] after:h-[5px] after:w-[14%] after:rounded-b-[6px] after:border after:border-t-0 after:border-border-strong after:bg-surface-2" />
              </div>
            </article>

            <article data-mascot-surface="card" className={cn(CARD, "col-[9/13] items-center")}>
              <div className={HEAD}>
                <span className={label}>
                  <b className="text-ink">{t("work.mobile")}</b>
                </span>
              </div>
              <div className="relative m-auto aspect-9/19 w-[min(200px,56vw)] rounded-[44px] border border-border-strong bg-surface-3 p-2.5 shadow-raised">
                <span className="absolute top-2 left-1/2 z-3 h-4.5 w-[30%] -translate-x-1/2 rounded-full bg-bg" />
                <div className="@container relative h-full overflow-hidden rounded-[34px] bg-surface-2" ref={phoneScreenRef}>
                  <MockPhone />
                </div>
              </div>
            </article>

            <article data-mascot-surface="card" className={cn(CARD, "col-[1/5] items-center")}>
              <div className={HEAD}>
                <span className={label}>
                  <b className="text-ink">{t("work.tablet")}</b>
                </span>
              </div>
              <div className="m-auto aspect-3/4 w-[min(100%,280px)] rounded-[22px] border border-border-strong bg-surface-3 p-[4.5%] shadow-raised">
                <div className="@container relative h-full overflow-hidden rounded-xl bg-surface-2" ref={tabletScreenRef}>
                  <MockTablet />
                </div>
              </div>
            </article>

            <article data-mascot-surface="card" className={cn(CARD, "col-[5/13]")}>
              <div className={HEAD}>
                <span className={label}>
                  <b className="text-ink">{t("work.bp")}</b>
                </span>
              </div>
              <PlutoBlueprint />
            </article>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
