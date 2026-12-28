import { expect, test, type Page } from "@playwright/test";
import { open, scrollTo, untilIdle } from "./helpers.ts";

const mascot = (page: Page) => page.locator(".walker.mascot");
const balloon = (page: Page) => page.locator(".mascot-balloon.is-open");
const topOf = (page: Page, selector: string) =>
  page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().top + scrollY, selector);
/** Clica no corpo como a pessoa clicaria, pela posição na tela. */
async function poke(page: Page) {
  const box = (await page.locator(".mascot-hit").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
async function pause(page: Page) {
  await page.clock.pauseAt(Date.now() + 60_000);
}

/** Balão inteiro na tela e sem cobrir texto, link, botão, campo ou o menu. */
async function balloonIsClear(page: Page) {
  const bad = await page.evaluate(() => {
    const b = document.querySelector(".mascot-balloon")!.getBoundingClientRect();
    const out: string[] = [];
    if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) out.push("fora da tela");
    const touch = (r: DOMRect) => r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1;
    const seen = (e: Element) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest(".sr-only");
    const texts = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (texts.nextNode()) {
      const n = texts.currentNode;
      if (!n.textContent!.trim() || !seen(n.parentElement!)) continue;
      range.selectNodeContents(n);
      if ([...range.getClientRects()].some(touch)) out.push(n.textContent!.slice(0, 30));
    }
    for (const e of document.querySelectorAll("main :is(a,button,input,textarea), .foot a, #nav"))
      if (seen(e) && touch(e.getBoundingClientRect())) out.push(e.tagName);
    return out;
  });
  expect(bad, (await page.locator(".mascot-balloon").textContent())!).toEqual([]);
}

/** Anota cada fala e cada aceno no momento em que acontecem, em cada carregamento da página. */
const keepLog = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { said: string[]; waves: number };
    w.said = [];
    w.waves = 0;
    let wasOpen = false;
    let was: string | undefined;
    new MutationObserver(() => {
      const open = document.querySelector(".mascot-balloon.is-open");
      if (open && !wasOpen) w.said.push(open.textContent!);
      wasOpen = !!open;
      const state = document.querySelector<HTMLElement>(".walker.mascot")?.dataset.mascotState;
      if (state === "wave" && was !== "wave") w.waves++;
      was = state;
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["class", "data-mascot-state"] });
  });
const readLog = (page: Page) =>
  page.evaluate(() => {
    const { said, waves } = window as unknown as { said: string[]; waves: number };
    return { said, waves };
  });
/** Avança o relógio até o aceno, com folga para máquina lenta. */
const untilWave = (page: Page) =>
  expect
    .poll(async () => {
      await page.clock.runFor(100);
      return (await readLog(page)).waves;
    }, { intervals: [20], timeout: 15_000 })
    .toBe(1);

test("N3: cumprimenta na primeira visita, e ao recarregar não repete", async ({ page }) => {
  await keepLog(page);
  await open(page, { talkative: true });
  await untilWave(page);
  if (await balloon(page).count()) await balloonIsClear(page);
  await page.clock.runFor(6000);
  expect(await readLog(page)).toEqual({ said: ["Olá! Quer ver os projetos?"], waves: 1 });
  await expect(balloon(page)).toHaveCount(0);

  await page.reload();
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", /idle|walk/, { timeout: 15_000 });
  await page.clock.runFor(8000);
  expect(await readLog(page)).toEqual({ said: [], waves: 0 });
});

test("outra visita: só um aceno, sem balão", async ({ page }) => {
  await keepLog(page);
  await page.addInitScript(() => localStorage.setItem("pf-met", "1"));
  await open(page, { talkative: true });
  await untilWave(page);
  await page.clock.runFor(6000);
  expect(await readLog(page)).toEqual({ said: [], waves: 1 });
});

test("balão leva aos projetos, sem tirar o foco nem entrar no Tab", async ({ page }) => {
  await open(page, { talkative: true });
  await page.clock.runFor(1500);
  const link = balloon(page).locator("a");
  await expect(link).toHaveAttribute("href", "#projetos");
  await expect(link).toHaveAttribute("tabindex", "-1");
  const before = await page.evaluate(() => document.activeElement!.tagName);
  await link.click();
  expect(await page.evaluate(() => document.activeElement!.tagName)).toBe(before);
  await expect(page).toHaveURL(/#projetos$/);
});

test("Projetos: aponta para o primeiro card uma vez", async ({ page }) => {
  await open(page, { talkative: true });
  await page.clock.runFor(8000);
  await pause(page);
  const at = async () => scrollTo(page, (await topOf(page, "#projetos .stack__card")) - 200);
  await at();
  await page.waitForTimeout(900);
  await page.clock.runFor(800);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "point");
  await expect(mascot(page)).toHaveAttribute("data-mascot-target", "card");
  if (await balloon(page).count()) {
    await expect(balloon(page)).toHaveText("Comece por este aqui.");
    await balloonIsClear(page);
  }
  await page.clock.runFor(2500);
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-state", "point");
  await scrollTo(page, 0);
  await page.clock.runFor(1500);
  await at();
  await page.waitForTimeout(600);
  await page.clock.runFor(800);
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-state", "point");
});

test("Skills: pede ajuda e depois monta a pirâmide", async ({ page }) => {
  await open(page, { talkative: true });
  await page.clock.runFor(8000);
  await pause(page);
  await scrollTo(page, await topOf(page, "#skills"));
  await page.waitForTimeout(600);
  await page.clock.runFor(900);
  await expect(balloon(page)).toHaveText("Me ajuda a empilhar?");
  await balloonIsClear(page);
  await page.clock.runFor(2000);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "build");
  await expect(balloon(page)).toHaveCount(0);
});

test("intervalo de 20 s entre falas automáticas", async ({ page }) => {
  await open(page, { talkative: true });
  await page.clock.runFor(1500);
  await expect(balloon(page)).toHaveCount(1); // cumprimento
  await scrollTo(page, await topOf(page, "#contato"));
  await page.waitForTimeout(900);
  await page.clock.runFor(1500);
  await expect(balloon(page)).toHaveCount(0); // cedo demais
  await scrollTo(page, 0);
  await page.clock.runFor(20_000);
  await scrollTo(page, await topOf(page, "#contato"));
  await page.waitForTimeout(600);
  await page.clock.runFor(1500);
  await expect(balloon(page)).toHaveText("Eu levo sua mensagem.");
  await balloonIsClear(page);
});

test("clique: pula e fala sem repetir; Esc fecha; o foco fica onde estava", async ({ page }) => {
  await open(page);
  await page.clock.runFor(8000);
  await pause(page);
  await page.locator("#nav a").first().focus();
  let previous = "";
  for (let i = 0; i < 8; i++) {
    await poke(page);
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "talk");
    const said = (await balloon(page).textContent())!;
    expect(said).not.toBe(previous);
    previous = said;
    await balloonIsClear(page);
    await page.clock.runFor(1000); // devagar: não conta como cinco cliques em 3 s
  }
  await expect(page.locator("#nav a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(balloon(page)).toHaveCount(0);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "idle");
  await poke(page);
  await page.mouse.click(683, 400); // fora
  await expect(balloon(page)).toHaveCount(0);
});

test("cinco cliques em 3 s: tonto por 2 s, ignorando cliques", async ({ page }) => {
  await open(page);
  await page.clock.runFor(8000);
  await pause(page);
  for (let i = 0; i < 5; i++) {
    await poke(page);
    await page.clock.runFor(200);
  }
  await expect(mascot(page)).toHaveAttribute("data-mascot-pose", "dizzy");
  await expect(balloon(page)).toHaveText("Opa, fiquei tonto!");
  await poke(page);
  await expect(balloon(page)).toHaveText("Opa, fiquei tonto!");
  await expect(mascot(page)).toHaveAttribute("data-mascot-pose", "dizzy");
  await page.clock.runFor(2100);
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-pose", "dizzy");
  await poke(page);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "talk");
});

test("N14: 30 s parado dorme sem pedir quadros; mover o mouse acorda", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { frames: number };
    w.frames = 0;
    const real = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => {
      w.frames++;
      return real(fn);
    };
  });
  await open(page);
  await page.mouse.move(600, 300);
  await page.clock.runFor(25_000);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "idle");
  await page.clock.runFor(6000);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "sleep");
  const frames = () => page.evaluate(() => (window as unknown as { frames: number }).frames);
  await page.clock.runFor(1000);
  const before = await frames();
  await page.clock.runFor(3000);
  expect((await frames()) - before).toBe(0);
  await page.mouse.move(620, 310);
  await page.clock.runFor(300);
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-state", "sleep");
});

test("N15: tema e idioma", async ({ page }) => {
  await open(page);
  await page.clock.runFor(8000);
  await pause(page);
  await page.getByRole("switch").click();
  await page.clock.runFor(100);
  await expect(mascot(page)).toHaveAttribute("data-mascot-pose", "shades");
  await page.clock.runFor(2100);
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-pose", "shades");
  await page.getByRole("switch").click();
  await page.clock.runFor(100);
  await expect(mascot(page)).toHaveAttribute("data-mascot-pose", "lantern");
  await page.clock.runFor(2100);
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.clock.runFor(100);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "wave");
  await expect(balloon(page)).toHaveText("Hey! How are you?");
  await balloonIsClear(page);
  await page.getByRole("button", { name: "PT", exact: true }).click();
  await page.clock.runFor(100);
  await expect(balloon(page)).toHaveText("Oi! Tudo bem?");
});

test("olha o card sob o mouse e o cubo clicado, sem andar; senta no rodapé", async ({ page }) => {
  await open(page);
  await page.clock.runFor(8000);
  await pause(page);
  await scrollTo(page, (await topOf(page, "#work [data-mascot-surface]")) - 260);
  await page.waitForTimeout(900);
  await page.clock.runFor(1000);
  await untilIdle(page);
  const place = () => mascot(page).evaluate((e) => e.style.transform);
  const before = await place();
  const card = (await page.locator("#work [data-mascot-surface]").first().boundingBox())!;
  await page.mouse.move(card.x + card.width / 2, card.y + 60);
  await expect(mascot(page)).toHaveAttribute("data-mascot-pose", "look");
  await page.clock.runFor(500);
  expect(await place()).toBe(before);
  await page.mouse.move(5, 300);
  await expect(mascot(page)).not.toHaveAttribute("data-mascot-pose", "look");

  await scrollTo(page, await topOf(page, "#skills"));
  await page.waitForTimeout(600);
  await page.clock.runFor(29_000);
  await page.mouse.move(8, 300);
  await page.clock.runFor(6000);
  await untilIdle(page);
  await page.locator(".pf-cube").first().click();
  await expect(mascot(page)).toHaveAttribute("data-mascot-pose", "look");

  await scrollTo(page, 1e6);
  await page.clock.runFor(1500);
  await expect(mascot(page)).toHaveAttribute("data-mascot-pose", "rest");
});

for (const width of [360, 390, 768, 1366, 1920])
  for (const lang of ["pt", "en"])
    test(`10.3: balão sem sobreposição, ${width}px ${lang}`, async ({ page }) => {
      const height = { 360: 740, 390: 844, 768: 1024, 1366: 768, 1920: 1080 }[width]!;
      await page.setViewportSize({ width, height });
      await page.addInitScript((l) => localStorage.setItem("pf-lang", l), lang);
      await open(page);
      await pause(page);
      let opened = 0;
      for (const id of ["inicio", "sobre", "work", "experiencia", "projetos", "contato"]) {
        await scrollTo(page, await topOf(page, `#${id}`));
        await page.waitForTimeout(1500);
        await page.clock.runFor(5000);
        if (await mascot(page).evaluate((e) => e.classList.contains("is-gone"))) continue;
        for (let i = 0; i < 2; i++) {
          await poke(page);
          if (await balloon(page).count()) {
            opened++;
            await balloonIsClear(page);
          }
          await page.clock.runFor(1500);
        }
      }
      console.log(`${width} ${lang}: balão coube em ${opened}`);
      expect(opened).toBeGreaterThan(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
