import { expect, test } from "@playwright/test";
import { open, probe, quiet, scrollTo, STANDING } from "./helpers.ts";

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
  test.slow(); // rolagens suaves em tempo real: leva 16 s sozinho
  await quiet(page);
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

test("roda do mouse: o paraquedas fica aberto entre um clique e outro", async ({ page }) => {
  await open(page);
  await page.mouse.move(700, 400);
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(".walker.mascot")!;
    const w = window as unknown as { chuteOpened: number; chuteClosed: number };
    w.chuteOpened = w.chuteClosed = 0;
    let was = false;
    new MutationObserver(() => {
      const now = el.dataset.mascotState === "glide";
      if (now && !was) w.chuteOpened++;
      if (!now && was) w.chuteClosed++;
      was = now;
    }).observe(el, { attributes: true, attributeFilter: ["data-mascot-state"] });
  });
  await page.clock.pauseAt(Date.now() + 60_000); // o intervalo entre os cliques não depende da máquina
  const y = await page.evaluate(() => scrollY);
  for (let i = 1; i <= 6; i++) {
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y + 300 * i);
    await page.waitForTimeout(50); // o aviso de fim de rolagem vem do navegador, fora do relógio
    await page.clock.runFor(120);
    await expect(page.locator(".walker.mascot .chute")).toBeVisible();
    const chute = (await page.locator(".walker.mascot .chute").boundingBox())!;
    if (i > 3) expect(chute.x >= 0 && chute.x + chute.width <= page.viewportSize()!.width).toBe(true);
  }
  const count = () => page.evaluate(() => [(window as unknown as { chuteOpened: number }).chuteOpened, (window as unknown as { chuteClosed: number }).chuteClosed]);
  expect(await count()).toEqual([1, 0]);
  await page.clock.runFor(1000);
  expect(await count()).toEqual([1, 1]);
  await expect(page.locator(".walker.mascot .chute")).toBeHidden();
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
          let now = await probe(page);
          // trocando de lugar por conta própria: no ar vale a pose de queda, e ele pousa logo
          if (["fall", "jump"].includes(now.state!)) {
            await page.clock.runFor(700);
            now = await probe(page);
          }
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
  expect([...STANDING, "sleep"]).toContain(now.state); // 30 s sem ninguém mexer: pode ter dormido
  expect(now.gone).toBe(false);
});

test("passeia sozinho com pausas: anda bastante, descansa e nunca passa de 5 s sem parar", async ({ page }) => {
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await page.mouse.move(8, 300); // o salto do relógio o fez dormir
  let moving = 0;
  let streak = 0;
  let longest = 0;
  let distance = 0;
  let last: number | null = null;
  for (let i = 0; i < 125; i++) {
    await page.clock.runFor(200);
    const { state, x } = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(".walker.mascot")!;
      return { state: el.dataset.mascotState!, x: el.getBoundingClientRect().left };
    });
    streak = state === "walk" ? streak + 1 : 0;
    longest = Math.max(longest, streak);
    if (state === "walk") moving++;
    if (last !== null) distance += Math.abs(x - last);
    last = x;
  }
  expect(moving / 125).toBeGreaterThan(0.2);
  expect(moving / 125).toBeLessThan(0.85); // também descansa
  expect(longest * 200).toBeLessThanOrEqual(5000);
  expect(distance).toBeGreaterThan(400);
});

test("20 trocas de seção: o número de listeners não cresce", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { listeners: number };
    w.listeners = 0;
    const { addEventListener: add, removeEventListener: remove } = EventTarget.prototype;
    EventTarget.prototype.addEventListener = function (...args: Parameters<typeof add>) {
      const options = args[2];
      if (typeof options !== "object" || !options?.once) w.listeners++; // uso único some sozinho
      return add.apply(this, args);
    };
    EventTarget.prototype.removeEventListener = function (...args: Parameters<typeof remove>) {
      w.listeners--;
      return remove.apply(this, args);
    };
  });
  await open(page);
  const visit = async (times: number) => {
    for (let i = 0; i < times; i++) {
      const id = ["sobre", "work", "projetos", "skills", "contato"][i % 5];
      await scrollTo(page, await page.evaluate((s) => document.getElementById(s)!.getBoundingClientRect().top + scrollY, id));
      await page.clock.runFor(300);
    }
    await scrollTo(page, 0);
    await page.clock.runFor(1500);
    await page.waitForTimeout(500);
    return page.evaluate(() => (window as unknown as { listeners: number }).listeners);
  };
  const before = await visit(5); // o que carrega sob demanda já entrou
  expect(await visit(20)).toBeLessThanOrEqual(before);
});
