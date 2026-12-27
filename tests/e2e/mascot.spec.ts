import { expect, test, type Page } from "@playwright/test";

/** Abre a página com o relógio controlado e espera o mascote entrar. */
async function open(page: Page, url = "/") {
  await page.clock.install();
  await page.goto(url);
  await expect
    .poll(async () => {
      await page.clock.runFor(100);
      return page.locator(".walker.mascot").getAttribute("data-mascot-state").catch(() => null);
    })
    .toBe("idle");
}

/** Rola e espera o navegador avisar que a rolagem terminou (evento real, fora do relógio). */
async function scrollTo(page: Page, top: number) {
  await page.evaluate(
    (y) =>
      new Promise<void>((done) => {
        const max = document.documentElement.scrollHeight - innerHeight;
        const to = Math.round(Math.max(0, Math.min(max, y)));
        if (Math.abs(to - scrollY) < 1) return done();
        addEventListener("scrollend", () => done(), { once: true });
        window.scrollTo({ top: to, behavior: "instant" });
      }),
    top,
  );
}

/** Onde estão os pés e qual é o piso visível logo abaixo deles. */
const probe = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(".walker.mascot")!;
    const body = el.querySelector("svg")!.getBoundingClientRect();
    const x = (body.left + body.right) / 2;
    const feet = body.bottom;
    const gone = el.classList.contains("is-gone");
    const floors = [...document.querySelectorAll<HTMLElement>("[data-mascot-surface]")]
      .map((s) => ({ s, r: s.getBoundingClientRect() }))
      .filter(({ s, r }) => {
        if (x < r.left || x > r.right || r.top > innerHeight) return false;
        const hit = document.elementFromPoint(x, Math.min(innerHeight - 1, r.top + 4));
        return !!hit && (s.contains(hit) || s.dataset.mascotSurface === "plataforma");
      })
      .map(({ r }) => Math.abs(r.top - feet));
    const overImage = [...document.querySelectorAll<HTMLElement>(".pf-project img")].some((img) => {
      const r = img.getBoundingClientRect();
      if (r.right <= body.left || r.left >= body.right || r.bottom <= body.top || r.top >= body.bottom) return false;
      return document.elementsFromPoint(x, (body.top + body.bottom) / 2).includes(img);
    });
    return {
      state: el.dataset.mascotState,
      gone,
      gap: Math.min(Math.abs(innerHeight - feet), ...floors),
      inside: body.left >= -1 && body.right <= innerWidth + 1 && body.top >= 0 && feet <= innerHeight + 1,
      navOk: body.top >= document.getElementById("nav")!.getBoundingClientRect().bottom - 1,
      overImage,
    };
  });

const STANDING = ["idle", "walk", "land"];

test("N1: do topo ao fim de uma vez, no chão em até 300 ms", async ({ page }) => {
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  for (const top of [1e6, 0]) {
    await scrollTo(page, top);
    await page.clock.runFor(300);
    const now = await probe(page);
    expect(now).toMatchObject({ gone: false, inside: true });
    expect(STANDING).toContain(now.state);
    expect(now.gap).toBeLessThanOrEqual(2);
  }
});

test("rolagem rápida: plana dentro da tela e pousa quando a rolagem para", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".walker.mascot")).toHaveAttribute("data-mascot-state", /idle|walk/);
  // navegador zerado compila efeitos na primeira passada e trava a página; aquece antes de medir
  for (const top of [5000, 0, 5000, 0]) {
    await page.evaluate(
      (y) =>
        new Promise<void>((done) => {
          addEventListener("scrollend", () => setTimeout(done, 1500), { once: true });
          window.scrollTo({ top: y, behavior: "smooth" });
        }),
      top,
    );
  }
  const log = await page.evaluate(
    () =>
      new Promise<{ states: string[]; outside: number; landedMs: number }>((done) => {
        const el = document.querySelector<HTMLElement>(".walker.mascot")!;
        const states: string[] = [];
        let outside = 0;
        let end = 0;
        addEventListener("scrollend", () => (end = performance.now()), { once: true });
        window.scrollTo({ top: 5000, behavior: "smooth" });
        (function look() {
          const state = el.dataset.mascotState!;
          if (states.at(-1) !== state) states.push(state);
          const r = el.getBoundingClientRect();
          if (state === "glide" && (r.top < 0 || r.bottom > innerHeight || r.left < -1 || r.right > innerWidth + 1)) outside++;
          if (end && ["land", "idle"].includes(state)) return done({ states, outside, landedMs: performance.now() - end });
          requestAnimationFrame(look);
        })();
      }),
  );
  expect(log.states.join(" ")).toMatch(/glide fall land/);
  expect(log.outside).toBe(0);
  expect(log.landedMs).toBeLessThanOrEqual(400); // tempo real, com folga para a máquina de teste
});

test("rolagem lenta: acompanha o piso sem escorregar", async ({ page }) => {
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await scrollTo(page, await page.evaluate(() => document.getElementById("work")!.getBoundingClientRect().top + scrollY - 150));
  await page.clock.runFor(1000);
  await page.waitForTimeout(1000); // a entrada da seção roda no tempo real, fora do relógio
  const far: string[] = [];
  let y = await page.evaluate(() => scrollY);
  for (let i = 0; i < 60; i++) {
    await scrollTo(page, (y += 8));
    await page.clock.runFor(17);
    const now = await probe(page);
    if (["idle", "walk"].includes(now.state!) && !now.gone && now.gap > 2) far.push(`${y}: ${JSON.stringify(now)}`);
  }
  expect(far).toEqual([]);
});

test("N2: para baixo e para cima 10 vezes", async ({ page }) => {
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  for (let i = 0; i < 10; i++) {
    await scrollTo(page, i % 2 ? 0 : 1e6);
    await page.clock.runFor(120);
    expect((await probe(page)).inside).toBe(true);
  }
  await page.clock.runFor(1000);
  const now = await probe(page);
  expect(["glide", "fall"]).not.toContain(now.state);
  expect(now).toMatchObject({ gone: false, inside: true });
});

for (const width of [768, 1366, 1920])
  for (const theme of ["dark", "light"])
    test(`Projetos: pés no piso em 20 pontos, ${width}px ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 768 ? 1024 : width === 1366 ? 768 : 1080 });
      await page.addInitScript((t) => localStorage.setItem("pf-theme", t), theme);
      await open(page);
      await page.clock.pauseAt(Date.now() + 60_000);
      const [from, to] = await page.evaluate(() => {
        const r = document.getElementById("projetos")!.getBoundingClientRect();
        return [r.top + scrollY, r.bottom + scrollY - innerHeight];
      });
      const points = Array.from({ length: 20 }, (_, i) => from + ((to - from) * (i + 0.5)) / 20);
      const found: string[] = [];
      let shown = 0;
      for (const top of [...points, ...points.toReversed()]) {
        await scrollTo(page, top);
        // 1 s e 2,5 s depois: o conteúdo que entra animado já assentou
        for (const wait of [1000, 1500]) {
          await page.clock.runFor(wait);
          const now = await probe(page);
          if (now.gone) continue;
          shown++;
          const ok = STANDING.includes(now.state!) && now.gap <= 2 && now.navOk && !now.overImage;
          if (!ok) found.push(`${Math.round(top)} +${wait}: ${JSON.stringify(now)}`);
        }
      }
      expect(found).toEqual([]);
      expect(shown).toBeGreaterThan(40);
    });

test("Skills: monta a pirâmide e volta ao chão", async ({ page }) => {
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await scrollTo(page, await page.evaluate(() => document.getElementById("skills")!.getBoundingClientRect().top + scrollY));
  await page.clock.runFor(1500);
  expect((await probe(page)).state).toBe("build");
  await page.clock.runFor(40_000);
  expect(await page.locator(".pf-cube:disabled").count()).toBe(0);
  const now = await probe(page);
  expect(now.gap).toBeLessThanOrEqual(2);
  expect(STANDING).toContain(now.state);
  expect(now.gone).toBe(false);
});

test("parado: nenhum quadro agendado depois da volta curta", async ({ page }) => {
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window);
    (window as unknown as { frames: number }).frames = 0;
    window.requestAnimationFrame = (fn) => {
      (window as unknown as { frames: number }).frames++;
      return real(fn);
    };
  });
  await open(page);
  await page.clock.runFor(10_000);
  const count = () => page.evaluate(() => (window as unknown as { frames: number }).frames);
  const before = await count();
  await page.clock.runFor(3000);
  expect((await count()) - before).toBe(0);
});
