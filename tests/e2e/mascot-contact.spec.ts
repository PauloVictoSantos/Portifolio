import { expect, test, type Page } from "@playwright/test";
import { open, scrollTo } from "./helpers.ts";

const TEXT = { name: "Teste", email: "teste@example.com", message: "Mensagem de teste" };
const mascot = (page: Page) => page.locator(".walker.mascot");
const balloon = (page: Page) => page.locator(".mascot-balloon.is-open");
const send = (page: Page) => page.locator(".contact-form button[type=submit]");

type Reply = "ok" | "refused" | "500" | "offline";

/** Simula o servidor. A resposta "ok" reaproveita o formato real da Server Action, trocando só o resultado. */
async function server(page: Page, reply: Reply) {
  const calls = { count: 0, release: () => {} };
  const gate = new Promise<void>((go) => (calls.release = go));
  await page.route("**/*", async (route) => {
    const request = route.request();
    if (request.method() !== "POST" || !request.headers()["next-action"]) return route.fallback();
    calls.count++;
    await gate;
    if (reply === "offline") return route.abort("internetdisconnected");
    if (reply === "500") return route.fulfill({ status: 500, body: "erro" });
    const response = await route.fetch();
    const body = await response.text();
    expect(body).toContain('"status":"error"');
    await route.fulfill({
      response,
      body: reply === "ok" ? body.replace(/\{"status":"error"[^}]*\}/, '{"status":"success"}') : body,
    });
  });
  return calls;
}

/** Abre no formulário e passa a anotar cada estado e cada fala. */
async function openForm(page: Page) {
  await open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await scrollTo(page, await page.locator(".contact-form").evaluate((f) => f.getBoundingClientRect().top + scrollY - 180));
  await page.waitForTimeout(900); // entrada animada da seção, em tempo real
  await page.clock.runFor(1500);
  await page.evaluate(() => {
    const w = window as unknown as { states: string[]; said: string[] };
    w.states = [];
    w.said = [];
    const el = document.querySelector<HTMLElement>(".walker.mascot")!;
    const b = document.querySelector<HTMLElement>(".mascot-balloon")!;
    new MutationObserver(() => w.states.push(el.dataset.mascotState!)).observe(el, { attributeFilter: ["data-mascot-state"] });
    new MutationObserver(() => b.classList.contains("is-open") && w.said.push(b.textContent!)).observe(b, { attributeFilter: ["class"] });
  });
}
const log = (page: Page) =>
  page.evaluate(() => {
    const { states, said } = window as unknown as { states: string[]; said: string[] };
    return { states, said };
  });
async function fill(page: Page) {
  for (const [name, value] of Object.entries(TEXT)) await page.locator(`.contact-form [name=${name}]`).fill(value);
}
const typed = (page: Page) =>
  page.evaluate(() => Object.fromEntries(["name", "email", "message"].map((n) => [n, document.querySelector<HTMLInputElement>(`[name=${n}]`)!.value])));

/** O balão não cobre texto, link, botão ou campo, e está inteiro na tela. */
async function balloonIsClear(page: Page) {
  const bad = await page.evaluate(() => {
    const b = document.querySelector(".mascot-balloon")!.getBoundingClientRect();
    const out: string[] = [];
    if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) out.push("fora da tela");
    const touch = (r: DOMRect) => r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1;
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!n.textContent!.trim() || !n.parentElement!.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      range.selectNodeContents(n);
      if ([...range.getClientRects()].some(touch)) out.push(n.textContent!.slice(0, 30));
    }
    for (const e of document.querySelectorAll("main :is(a,button,input,textarea), #nav")) if (touch(e.getBoundingClientRect())) out.push(e.tagName);
    return out;
  });
  expect(bad).toEqual([]);
}

test("N4: confirmado: carry, deliver e celebrate, nessa ordem", async ({ page }) => {
  const calls = await server(page, "ok");
  await openForm(page);
  await fill(page);
  await page.clock.runFor(1500);
  await send(page).click();
  await page.clock.runFor(1000);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "carry");
  // resposta ainda não chegou: nada de comemorar
  expect((await log(page)).states).not.toContain("deliver");
  // o anúncio para leitor de tela: conta quantas vezes o resultado aparece em região viva
  await page.evaluate(() => {
    const w = window as unknown as { announced: string[] };
    w.announced = [];
    for (const live of document.querySelectorAll("[aria-live],[role=status],[role=alert]"))
      new MutationObserver(() => w.announced.push(live.textContent!.trim())).observe(live, { childList: true, characterData: true, subtree: true });
  });
  calls.release();
  // a mensagem do formulário não espera a animação
  await expect(page.locator("#formNote")).toHaveText("Mensagem enviada. Obrigado!");
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "deliver");
  await page.clock.runFor(2200);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "celebrate");
  await expect(balloon(page)).toHaveText("Mensagem enviada!");
  await balloonIsClear(page);
  await page.clock.runFor(8000);
  const { states } = await log(page);
  const from = states.indexOf("carry");
  expect(states.slice(from, from + 4)).toEqual(["carry", "deliver", "celebrate", "idle"]);
  expect(await page.evaluate(() => (window as unknown as { announced: string[] }).announced)).toEqual(["Mensagem enviada. Obrigado!"]);
  await expect(balloon(page)).toHaveCount(0);
  expect(await typed(page)).toEqual({ name: "", email: "", message: "" });
});

for (const [title, reply] of [
  ["N5: resposta 500", "500"],
  ["N6: sem conexão", "offline"],
  ["servidor responde que não enviou", "refused"],
] as const)
  test(`${title}: triste, texto preservado e nenhuma comemoração`, async ({ page }) => {
    const calls = await server(page, reply);
    await openForm(page);
    await fill(page);
    await page.clock.runFor(1500);
    await send(page).click();
    await page.clock.runFor(500);
    calls.release();
    await expect(page.locator("#formNote")).toHaveText(/^Não foi possível enviar/);
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "sad");
    await expect(balloon(page)).toHaveText("Não foi. Tenta de novo?");
    await balloonIsClear(page);
    await page.clock.runFor(6000);
    const { states } = await log(page);
    const from = states.indexOf("carry");
    expect(states.slice(from, from + 3)).toEqual(["carry", "sad", "idle"]);
    expect(states).not.toContain("celebrate");
    expect(states).not.toContain("deliver");
    expect(await typed(page)).toEqual(TEXT);
    await expect(send(page)).toBeEnabled(); // dá para tentar de novo
  });

test("N7: resposta em 6 s: aparece a fala de espera", async ({ page }) => {
  const calls = await server(page, "ok");
  await openForm(page);
  await fill(page);
  await page.clock.runFor(1500);
  await send(page).click();
  await page.clock.runFor(3800);
  await expect(balloon(page)).toHaveCount(0);
  await page.clock.runFor(400);
  await expect(balloon(page)).toHaveText("Só mais um pouquinho…");
  await balloonIsClear(page);
  await page.clock.runFor(1800);
  calls.release();
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "deliver");
});

test("N8: clique duplo em Enviar faz uma só requisição", async ({ page }) => {
  const calls = await server(page, "ok");
  await openForm(page);
  await fill(page);
  await send(page).dblclick();
  await page.waitForTimeout(300);
  calls.release();
  await expect(page.locator("#formNote")).toHaveText("Mensagem enviada. Obrigado!");
  expect(calls.count).toBe(1);
});

test("N9: aponta para o campo com erro, e o foco segue o formulário", async ({ page }) => {
  await openForm(page);
  const aims: number[] = [];
  for (const field of ["name", "email", "message"] as const) {
    await send(page).click();
    await page.clock.runFor(700);
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "point");
    await expect(mascot(page)).toHaveAttribute("data-mascot-target", field);
    await expect(page.locator(`.contact-form [name=${field}]`)).toBeFocused();
    aims.push(await mascot(page).locator("svg").evaluate((s) => parseFloat(s.style.getPropertyValue("--aim"))));
    await page.locator(`.contact-form [name=${field}]`).fill(TEXT[field]);
    await page.clock.runFor(300);
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "watch"); // digitou: para de apontar
  }
  // quanto mais embaixo o campo, mais o braço desce
  expect(Math.abs(aims[0])).toBeGreaterThan(Math.abs(aims[1]));
  expect(Math.abs(aims[1])).toBeGreaterThan(Math.abs(aims[2]));
});

test("N10: digitar por 10 s: observa sentado no formulário, sem balão", async ({ page }) => {
  await openForm(page);
  const field = page.locator(".contact-form [name=message]");
  await field.click();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.type("a");
    await page.clock.runFor(250);
  }
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "watch");
  await expect(mascot(page).locator("svg")).toHaveClass(/is-sitting/);
  expect((await log(page)).said).toEqual([]);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("a".repeat(40));
});

test("rolar para longe durante o envio: continua com a carta e mostra o resultado", async ({ page }) => {
  const calls = await server(page, "ok");
  await openForm(page);
  await fill(page);
  await page.clock.runFor(1500);
  await send(page).click();
  await page.clock.runFor(500);
  await scrollTo(page, 0);
  await page.clock.runFor(800);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "carry");
  await expect(mascot(page)).not.toHaveClass(/is-gone/);
  calls.release();
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "deliver");
  await page.clock.runFor(2200);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "celebrate");
});

for (const mode of ["celular", "movimento reduzido"] as const)
  test(`${mode}: mostra o envio sem voar`, async ({ page }) => {
    if (mode === "celular") await page.setViewportSize({ width: 390, height: 844 });
    else await page.emulateMedia({ reducedMotion: "reduce" });
    const calls = await server(page, "ok");
    await openForm(page);
    await fill(page);
    await page.clock.runFor(500);
    if (mode === "celular") expect((await log(page)).states).not.toContain("watch");
    await send(page).click();
    await page.clock.runFor(500);
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "carry");
    const place = () => mascot(page).evaluate((e) => e.style.transform);
    const before = await place();
    calls.release();
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "deliver");
    await page.clock.runFor(100);
    expect(await place()).toBe(before);
    await page.clock.runFor(400);
    await expect(mascot(page)).toHaveAttribute("data-mascot-state", "celebrate");
  });

test("link de e-mail: só acena", async ({ page }) => {
  await open(page);
  await page.clock.runFor(8000);
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault()));
  await page.locator('a[href^="mailto:"]').first().click();
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "wave");
  await page.clock.runFor(1200);
  await expect(mascot(page)).toHaveAttribute("data-mascot-state", "idle");
});
