import { expect, test } from "@playwright/test";
import { open, probe, scrollTo, STANDING } from "./helpers.ts";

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
