"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLang } from "@/lib/i18n";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { SectionHead } from "@/components/sections/section-head";
import { Reveal } from "@/components/interactions/reveal";
import {
  CompareSlider,
  type CompareSliderHandle,
} from "@/components/interactions/compare-slider";
import { setupSwarm, type SwarmInstance } from "@/components/interactions/swarm-rebuild";

/* ---------- conteúdo dos mockups (fonte da verdade para o Swarm Rebuild) ---------- */

function MockSite({ variant }: { variant: "wire" | "real" }) {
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
          <a data-sw="t">Produto</a>
          <a data-sw="d t">Preços</a>
          <a data-sw="d t">Blog</a>
        </nav>
        <span className="ms-btn" data-sw="b t">
          Entrar
        </span>
      </header>
      <section className="ms-hero">
        <div className="ms-copy">
          <h4 data-sw="t g">Seu negócio em um só painel</h4>
          <p data-sw="t">Pedidos, clientes e estoque sincronizados com o app em tempo real.</p>
          <span className="ms-btn ms-btn--acc" data-sw="b t">
            Começar grátis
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
          <small data-sw="t">Pedidos</small>
          <strong data-sw="t">128</strong>
        </li>
        <li data-sw="d">
          <small data-sw="t">Clientes</small>
          <strong data-sw="t">54</strong>
        </li>
        <li data-sw="d">
          <small data-sw="t">Estoque</small>
          <strong data-sw="t">312</strong>
        </li>
      </ul>
    </div>
  );
}

function MockPhone() {
  return (
    <div className="mp" data-swarm-src="" aria-hidden="true">
      <header className="mp-top">
        <span className="ms-logo" data-logo="">
          <i data-sw="b" />
          <b data-sw="t">Nimbus</b>
        </span>
        <span className="mp-av" data-sw="b" />
      </header>
      <h4 data-sw="t g">Olá, Ana</h4>
      <p data-sw="t">3 pedidos aguardando</p>
      <ul className="mp-list" data-sw="l">
        <li data-sw="b">
          <b data-sw="t">#1042</b>
          <span data-sw="t">Pronto</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">#1043</b>
          <span data-sw="t">Preparando</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">#1044</b>
          <span data-sw="t">Novo</span>
        </li>
      </ul>
      <span className="ms-btn ms-btn--acc mp-cta" data-sw="b t">
        Novo pedido
      </span>
    </div>
  );
}

function MockTablet() {
  return (
    <div className="mt" data-swarm-src="" aria-hidden="true">
      <header className="mt-top">
        <span className="ms-logo" data-logo="">
          <i data-sw="b" />
          <b data-sw="t">Nimbus</b>
        </span>
        <span className="ms-btn" data-sw="b t">
          Exportar
        </span>
      </header>
      <h4 data-sw="t g">Estoque</h4>
      <p data-sw="t">Atualizado agora · 3 lojas</p>
      <div className="mt-kpis">
        <div data-sw="b">
          <small data-sw="t">Itens</small>
          <strong data-sw="t">312</strong>
        </div>
        <div data-sw="d">
          <small data-sw="t">Em falta</small>
          <strong data-sw="t">8</strong>
        </div>
      </div>
      <ul className="mt-list" data-sw="l">
        <li data-sw="b">
          <b data-sw="t">Café 500 g</b>
          <span data-sw="t">42</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">Leite 1 L</b>
          <span data-sw="t">18</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">Pão integral</b>
          <span data-sw="t">9</span>
        </li>
        <li data-sw="d">
          <b data-sw="t">Açúcar 1 kg</b>
          <span data-sw="t">25</span>
        </li>
      </ul>
    </div>
  );
}

/* Blueprint de arquitetura — SVG estático do design (com pacotes animados via SMIL). */
const BLUEPRINT_SVG = `<svg viewBox="0 0 760 330" role="img" aria-label="Arquitetura de backend: clientes, API Gateway, serviços, dados e operação"><rect class="zone" x="12" y="4" width="136" height="322" rx="10"/><text class="z-t" x="22" y="318">CLIENTES</text><rect class="zone" x="156" y="4" width="144" height="322" rx="10"/><text class="z-t" x="166" y="318">BORDA</text><rect class="zone" x="314" y="4" width="148" height="322" rx="10"/><text class="z-t" x="324" y="318">SERVIÇOS</text><rect class="zone" x="480" y="4" width="144" height="322" rx="10"/><text class="z-t" x="490" y="318">DADOS</text><rect class="zone" x="628" y="4" width="128" height="322" rx="10"/><text class="z-t" x="638" y="318">OPERAÇÃO</text><path id="bp-e0" class="edge" d="M136 115.0 H152.0 V167.0 H168"/><path id="bp-e1" class="edge" d="M136 219.0 H152.0 V167.0 H168"/><path id="bp-e2" class="edge" d="M288 167.0 H307.0 V69.0 H326"/><path id="bp-e3" class="edge" d="M288 167.0 H307.0 V167.0 H326"/><path id="bp-e4" class="edge" d="M450 69.0 H471.0 V53.0 H492"/><path id="bp-e5" class="edge" d="M450 167.0 H471.0 V53.0 H492"/><path id="bp-e6" class="edge" d="M450 167.0 H471.0 V123.0 H492"/><path id="bp-e7" class="edge" d="M450 167.0 H471.0 V193.0 H492"/><path id="bp-e8" class="edge" d="M450 265.0 H471.0 V265.0 H492"/><path id="bp-eq" class="edge" d="M492 193.0 H474 V265.0 H450"/><path id="bp-el" class="edge" d="M228 144 V14 H692 V100"/><path id="bp-ec" class="edge" d="M692 260 V304 H388 V288"/><g class="node" id="bp-app"><rect x="24" y="92" width="112" height="46" rx="8"/><text class="n-t" x="36" y="112">APP MOBILE</text><text class="n-s" x="36" y="128">iOS · Android</text></g><g class="node" id="bp-web"><rect x="24" y="196" width="112" height="46" rx="8"/><text class="n-t" x="36" y="216">SITE / PAINEL</text><text class="n-s" x="36" y="232">Next.js</text></g><g class="node is-core" id="bp-gw"><rect x="168" y="144" width="120" height="46" rx="8"/><text class="n-t" x="180" y="164">API GATEWAY</text><text class="n-s" x="180" y="180">REST · HTTPS</text></g><g class="node" id="bp-auth"><rect x="326" y="46" width="124" height="46" rx="8"/><text class="n-t" x="338" y="66">AUTH</text><text class="n-s" x="338" y="82">JWT · OAuth</text></g><g class="node" id="bp-core"><rect x="326" y="144" width="124" height="46" rx="8"/><text class="n-t" x="338" y="164">CORE API</text><text class="n-s" x="338" y="180">Node · NestJS</text></g><g class="node" id="bp-worker"><rect x="326" y="242" width="124" height="46" rx="8"/><text class="n-t" x="338" y="262">WORKER</text><text class="n-s" x="338" y="278">jobs · e-mails</text></g><g class="node" id="bp-pg"><rect x="492" y="30" width="120" height="46" rx="8"/><text class="n-t" x="504" y="50">POSTGRESQL</text><text class="n-s" x="504" y="66">dados principais</text></g><g class="node" id="bp-redis"><rect x="492" y="100" width="120" height="46" rx="8"/><text class="n-t" x="504" y="120">REDIS</text><text class="n-s" x="504" y="136">cache · sessões</text></g><g class="node" id="bp-queue"><rect x="492" y="170" width="120" height="46" rx="8"/><text class="n-t" x="504" y="190">FILA</text><text class="n-s" x="504" y="206">RabbitMQ</text></g><g class="node" id="bp-s3"><rect x="492" y="242" width="120" height="46" rx="8"/><text class="n-t" x="504" y="262">STORAGE</text><text class="n-s" x="504" y="278">S3 · arquivos</text></g><g class="node" id="bp-logs"><rect x="640" y="100" width="104" height="46" rx="8"/><text class="n-t" x="652" y="120">LOGS</text><text class="n-s" x="652" y="136">métricas · alertas</text></g><g class="node" id="bp-ci"><rect x="640" y="214" width="104" height="46" rx="8"/><text class="n-t" x="652" y="234">CI/CD</text><text class="n-s" x="652" y="250">GitHub Actions</text></g><circle class="pk" r="3"><animateMotion dur="2.2s" repeatCount="indefinite"><mpath href="#bp-e0"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="2.65s" repeatCount="indefinite"><mpath href="#bp-e1"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="3.1s" repeatCount="indefinite"><mpath href="#bp-e2"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="3.55s" repeatCount="indefinite"><mpath href="#bp-e3"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="2.2s" repeatCount="indefinite"><mpath href="#bp-e4"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="2.65s" repeatCount="indefinite"><mpath href="#bp-e5"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="3.1s" repeatCount="indefinite"><mpath href="#bp-e6"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="3.55s" repeatCount="indefinite"><mpath href="#bp-e7"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="2.2s" repeatCount="indefinite"><mpath href="#bp-e8"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#bp-eq"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="3.6s" repeatCount="indefinite"><mpath href="#bp-el"/></animateMotion></circle><circle class="pk" r="3"><animateMotion dur="3.2s" repeatCount="indefinite"><mpath href="#bp-ec"/></animateMotion></circle></svg>`;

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
            if (!es[0].isIntersecting) return;
            io?.disconnect();
            setIoOpen(true);
            runT = window.setTimeout(() => void site?.run(), 1000);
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
    <section className="sec" id="work">
      <div className="container">
        <SectionHead eyebrow={t("work.eyebrow")} title={t("work.title")} desc={t("work.desc")} />
        <Reveal className="work">
          <div className="pf-bento">
            <article className="pf-bento__card bento-a">
              <div className="pf-bento__head">
                <span className="pf-label">
                  <b>{t("work.site")}</b>
                </span>
                <span className="pf-label">{t("work.drag")}</span>
              </div>
              <div className={`dv-laptop${lidOpen ? " is-open" : ""}`} ref={laptopRef}>
                <div className="dv-laptop__lid">
                  <CompareSlider
                    className={`dv-laptop__screen${building ? " is-building" : ""}`}
                    rootRef={compareRootRef}
                    apiRef={compareApiRef}
                    before={<MockSite variant="wire" />}
                    after={<MockSite variant="real" />}
                    labelBefore={t("work.before")}
                    labelAfter={t("work.after")}
                    ariaLabel={t("work.compare")}
                  />
                </div>
                <div className="dv-laptop__base" />
              </div>
            </article>

            <article className="pf-bento__card bento-b">
              <div className="pf-bento__head">
                <span className="pf-label">
                  <b>{t("work.mobile")}</b>
                </span>
              </div>
              <div className="pf-phone" style={{ "--w": "min(200px,56vw)" } as CSSProperties}>
                <span className="pf-phone__notch" />
                <div className="pf-phone__screen" ref={phoneScreenRef}>
                  <MockPhone />
                </div>
              </div>
            </article>

            <article className="pf-bento__card bento-t">
              <div className="pf-bento__head">
                <span className="pf-label">
                  <b>{t("work.tablet")}</b>
                </span>
              </div>
              <div className="dv-tablet" style={{ "--w": "min(100%,280px)" } as CSSProperties}>
                <div className="dv-tablet__screen" ref={tabletScreenRef}>
                  <MockTablet />
                </div>
              </div>
            </article>

            <article className="pf-bento__card bento-d">
              <div className="pf-bento__head">
                <span className="pf-label">
                  <b>Tech blueprint</b> · <span>{t("work.bp")}</span>
                </span>
              </div>
              <div className="pf-bp" dangerouslySetInnerHTML={{ __html: BLUEPRINT_SVG }} />
            </article>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
