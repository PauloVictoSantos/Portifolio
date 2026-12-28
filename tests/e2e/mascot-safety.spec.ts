import { expect, test, type Page } from "@playwright/test";
import { open, probe, scrollTo } from "./helpers.ts";

const SECTIONS = ["inicio", "sobre", "work", "experiencia", "projetos", "skills", "contato"];
const topOf = (page: Page, id: string) =>
  page.evaluate((s) => document.getElementById(s)!.getBoundingClientRect().top + scrollY, id);
const mascot = (page: Page) => page.locator(".walker.mascot");
const shown = (page: Page) => page.evaluate(() => getComputedStyle(document.querySelector(".walker.mascot")!).opacity !== "0");

/** Textos, links, botões e campos visíveis que tocam o desenho do mascote. Não usa a leitura do próprio mascote. */
const overlaps = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(".walker.mascot")!;
    const style = getComputedStyle(el);
    if (el.classList.contains("is-gone") || style.visibility === "hidden") return { gone: true, hits: [] as string[] };
    const m = el.querySelector("svg")!.getBoundingClientRect();
    // para a consulta de "o que aparece neste ponto" enxergar também o que não recebe clique
    const all = document.createElement("style");
    all.textContent = "*{pointer-events:auto!important}.mascot,.mascot *{pointer-events:none!important}";
    document.head.append(all);
    const hits: string[] = [];
    const check = (owner: Element, r: DOMRect, name: string) => {
      const l = Math.max(r.left, m.left);
      const t = Math.max(r.top, m.top);
      const w = Math.min(r.right, m.right) - l;
      const h = Math.min(r.bottom, m.bottom) - t;
      if (w <= 1 || h <= 1) return;
      const top = document.elementFromPoint(l + w / 2, t + h / 2);
      if (top && (owner.contains(top) || top.contains(owner))) hits.push(`${name} ${Math.round(w)}x${Math.round(h)}`);
    };
    const usable = (e: Element) => !e.closest(".mascot, .sr-only, script, style") && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (texts.nextNode()) {
      const node = texts.currentNode;
      if (!node.textContent!.trim() || !usable(node.parentElement!)) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) check(node.parentElement!, r, `texto "${node.textContent!.trim().slice(0, 24)}"`);
    }
    for (const node of document.querySelectorAll("a,button,input,textarea"))
      if (usable(node)) check(node, node.getBoundingClientRect(), node.tagName);
    all.remove();
    return { gone: false, hits };
  });

for (const width of [360, 390, 768, 1366, 1920])
  for (const theme of ["dark", "light"])
    for (const lang of ["pt", "en"])
      test(`10.3: sem sobreposição, ${width}px ${theme} ${lang}`, async ({ page }) => {
        test.setTimeout(60_000); // 14 paradas em tempo real
        const height = { 360: 740, 390: 844, 768: 1024, 1366: 768, 1920: 1080 }[width]!;
        await page.setViewportSize({ width, height });
        await page.addInitScript(
          ([t, l]) => {
            localStorage.setItem("pf-theme", t);
            localStorage.setItem("pf-lang", l);
          },
          [theme, lang],
        );
        // tempo real: aqui importa o conteúdo já assentado, e as entradas animadas não seguem o relógio de teste
        await page.goto("/");
        await expect(mascot(page)).toHaveAttribute("data-mascot-state", /idle|wave/, { timeout: 20_000 });
        const found: string[] = [];
        const seen: string[] = [];
        for (const id of SECTIONS)
          for (const part of [0, 0.5]) {
            await scrollTo(
              page,
              await page.evaluate(
                ([s, p]) => {
                  const r = document.getElementById(s as string)!.getBoundingClientRect();
                  return r.top + scrollY + r.height * (p as number);
                },
                [id, part] as const,
              ),
            );
            await page.waitForTimeout(1000);
            if (!["idle", "wave", "talk", "point"].includes((await mascot(page).getAttribute("data-mascot-state"))!)) continue; // a regra vale para ele parado
            const { gone, hits } = await overlaps(page);
            seen.push(gone ? "-" : id);
            if (hits.length) found.push(`${id} ${part}: ${hits.join(", ")}`);
          }
        expect(found).toEqual([]);
        expect(seen.filter((s) => s !== "-").length).toBeGreaterThan(0);
        console.log(`${width} ${theme} ${lang}: aparece em ${seen.filter((s) => s !== "-").length} de ${seen.length} paradas`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      });

test("N11: links e botões respondem com ele por perto", async ({ page }) => {
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await page.evaluate(() => {
    const w = window as unknown as { hit: Element | null };
    addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        w.hit = e.target as Element;
      },
      true,
    );
  });
  let tested = 0;
  const failed: string[] = [];
  for (const id of SECTIONS) {
    await scrollTo(page, await topOf(page, id));
    await page.waitForTimeout(800);
    await page.clock.runFor(1500);
    const targets = await page.evaluate(() => {
      const list = [...document.querySelectorAll<HTMLElement>("a,button:not(:disabled)")];
      return list.flatMap((el, i) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const top = r.width ? document.elementFromPoint(x, y) : null;
        return top && el.contains(top) ? [{ i, x, y }] : [];
      });
    });
  for (const { i, x, y } of targets) {
      await page.evaluate(() => ((window as unknown as { hit: Element | null }).hit = null));
      await page.mouse.click(x, y);
      const ok = await page.evaluate((n) => {
        const { hit } = window as unknown as { hit: Element | null };
        return !!hit && document.querySelectorAll("a,button:not(:disabled)")[n].contains(hit);
      }, i);
      tested++;
      if (!ok) failed.push(`${id} #${i}`);
    }
  }
  expect(failed).toEqual([]);
  expect(tested).toBeGreaterThan(40);
});

test("layout muda e um botão aparece onde ele está: sai em até 500 ms", async ({ page }) => {
  await open(page);
  await page.clock.runFor(8000);
  await page.clock.pauseAt(Date.now() + 60_000);
  expect((await overlaps(page)).gone).toBe(false);
  await page.evaluate(() => {
    const r = document.querySelector(".walker.mascot svg")!.getBoundingClientRect();
    const b = document.createElement("button");
    b.textContent = "novo";
    b.style.cssText = `position:absolute;z-index:9;left:${r.left}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px`;
    const main = document.querySelector("main")!;
    // o aviso de mudança de tamanho vem do navegador, fora do relógio: conta a partir dele
    const w = window as unknown as { warned: boolean };
    let first = true;
    new ResizeObserver(() => {
      if (!first) w.warned = true;
      first = false;
      if (b.isConnected) return;
      main.append(b);
      main.style.paddingBottom = "40px";
    }).observe(document.body);
  });
  await page.waitForFunction(() => (window as unknown as { warned: boolean }).warned, null, { polling: 50 });
  const state = await mascot(page).getAttribute("data-mascot-state");
  await page.clock.runFor(500);
  // até 3 px: o corpo alarga um instante ao pousar
  const { hits } = await overlaps(page);
  expect(hits.filter((h) => Number(/ (\d+)x\d+$/.exec(h)![1]) > 3), `estava em ${state}`).toEqual([]);
});

test("N12: esconder com Enter, recarregar e mostrar com Espaço", async ({ page }) => {
  await open(page);
  const button = page.locator("#mascotToggle");
  await expect(button).toHaveAccessibleName("Esconder mascote");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(button).toHaveAccessibleName("Hide mascot");
  // chega ao botão só com Tab, com foco visível
  await page.evaluate(() => document.querySelector<HTMLElement>("#nav a")!.focus());
  for (let i = 0; i < 20 && !(await button.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  expect(await button.evaluate((b) => getComputedStyle(b).outlineStyle)).toBe("solid");
  await page.keyboard.press("Enter");
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "hidden");
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleName("Show mascot");

  await page.reload();
  await expect(async () => {
    await page.clock.runFor(100);
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "hidden", { timeout: 50 });
  }).toPass();
  expect(await shown(page)).toBe(false);

  // escondido: o código do mascote não pede quadros (o GSAP dos projetos tem o próprio ciclo e não conta)
  await page.evaluate(() => {
    const w = window as unknown as { callers: Set<string> };
    w.callers = new Set();
    const real = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => {
      for (const url of new Error().stack!.match(/https?:[^)\s]+?\.js/g) ?? []) w.callers.add(url);
      return real(fn);
    };
  });
  const mascotFrames = () =>
    page.evaluate(async () => {
      const urls = [...(window as unknown as { callers: Set<string> }).callers];
      const code = await Promise.all(urls.map((u) => fetch(u).then((r) => r.text())));
      return code.filter((c) => c.includes("mascotState")).length;
    });
  await scrollTo(page, 2000);
  await page.clock.runFor(3000);
  expect(await mascotFrames()).toBe(0);
  await scrollTo(page, await topOf(page, "skills"));
  await page.clock.runFor(2000);
  expect(await page.locator(".pf-cube:disabled").count()).toBe(0);

  await scrollTo(page, 0);
  await button.focus();
  await page.keyboard.press("Space");
  await page.clock.runFor(1500);
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-state", "hidden");
  expect((await probe(page)).gone).toBe(false);
  expect(await mascotFrames()).toBe(1); // e a contagem acima enxerga mesmo o mascote
});

test("N13: movimento reduzido, posição fixa e pirâmide pronta", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  const place = () => mascot(page).evaluate((e) => (e.classList.contains("is-gone") ? null : e.style.transform));
  const places = new Set<string>();
  const states = new Set<string | null>();
  for (const id of SECTIONS) {
    await scrollTo(page, await topOf(page, id));
    for (let i = 0; i < 10; i++) {
      await page.clock.runFor(300);
      const at = await place();
      if (at) places.add(at);
      states.add(await mascot(page).getAttribute("data-mascot-state"));
    }
  }
  expect([...states].filter((s) => s !== "idle" && s !== "sleep")).toEqual([]); // nenhum estado de movimento
  expect([...places]).toHaveLength(1);
  expect(await page.locator(".pf-cube:disabled").count()).toBe(0);
  await expect(page.locator("#me")).toBeHidden();
});

test("movimento reduzido ligado e desligado com a página aberta", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.runFor(200);
  await scrollTo(page, 3000);
  await page.clock.runFor(100);
  expect(await mascot(page).getAttribute("data-mascot-state")).toBe("idle");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.runFor(1500);
  await scrollTo(page, 0);
  expect(["glide", "fall"]).toContain(await mascot(page).getAttribute("data-mascot-state"));
});

test("N16: armazenamento bloqueado, sem erro e com o botão funcionando", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage"])
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException("bloqueado", "SecurityError");
        },
      });
  });
  await open(page);
  await page.locator("#mascotToggle").click();
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "hidden");
  await page.locator("#mascotToggle").click();
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-state", "hidden");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.getByRole("switch").click();
  expect(errors).toEqual([]);
});

test("celular: não anda nem plana, monta a pirâmide e some com o teclado aberto", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  expect(await mascot(page).locator("svg").evaluate((s) => s.getBoundingClientRect().width)).toBeCloseTo(31.5, 0);
  const states = new Set<string | null>();
  for (const y of [1e6, 0, 1e6, 3000, 0]) {
    await scrollTo(page, y);
    for (let i = 0; i < 6; i++) {
      states.add(await mascot(page).getAttribute("data-mascot-state"));
      await page.clock.runFor(150);
    }
  }
  expect([...states].filter((s) => s !== "idle" && s !== "build")).toEqual([]);

  await page.locator("#stageWrap").evaluate((s) => window.scrollTo({ top: s.getBoundingClientRect().top + scrollY - 200, behavior: "instant" }));
  await page.waitForTimeout(400);
  await page.clock.runFor(1000);
  expect(await mascot(page).getAttribute("data-mascot-state")).toBe("build");
  await page.clock.runFor(40_000);
  expect(await page.locator(".pf-cube:disabled").count()).toBe(0);
  await expect(page.locator("#me")).toBeHidden();

  await page.locator("textarea").focus();
  await page.waitForTimeout(400);
  await page.clock.runFor(500);
  await page.setViewportSize({ width: 390, height: 480 });
  await page.waitForTimeout(300);
  await page.clock.runFor(800);
  expect(await mascot(page).evaluate((e) => e.classList.contains("is-gone"))).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await scrollTo(page, 0);
  await page.waitForTimeout(300);
  await page.clock.runFor(1500);
});

test("10.4: percorrer com Tab não prende nem rouba o foco", async ({ page }) => {
  await open(page);
  await expect(mascot(page)).toHaveAttribute("aria-hidden", "true");
  expect(await mascot(page).evaluate((e) => e.querySelectorAll("a,button,input,[tabindex]").length)).toBe(0);
  const total = await page.evaluate(
    () => [...document.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input,textarea,[tabindex='0']")].filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.tabIndex >= 0).length,
  );
  const visited: number[] = [];
  const stolen: string[] = [];
  // número fixo por elemento: a posição na página muda com as animações do Nimbus
  const idOf = (selector?: string) =>
    page.evaluate((css) => {
      const w = window as unknown as { ids?: Map<Element, number> };
      const ids = (w.ids ??= new Map());
      const e = css ? document.querySelector(css)! : document.activeElement!;
      if (!ids.has(e)) ids.set(e, ids.size);
      return { at: ids.get(e)!, name: `${e.tagName}#${e.id} ${e.textContent!.trim().slice(0, 20)}` };
    }, selector);
  for (let i = 0; i < total + 30; i++) {
    await page.keyboard.press("Tab");
    const now = await idOf();
    await page.clock.runFor(200);
    const after = await idOf();
    if (now.at !== after.at) stolen.push(`${now.name} -> ${after.name}`);
    if (visited.length > 10 && now.at === visited[0]) break;
    visited.push(now.at);
  }
  expect(stolen).toEqual([]);
  const last = (await idOf(".foot a")).at;
  expect(visited).toContain(last);
});
