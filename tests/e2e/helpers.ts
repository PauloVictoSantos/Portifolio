import { expect, type Page } from "@playwright/test";

/** Abre a página com o relógio controlado e espera o mascote entrar. */
export async function open(page: Page, url = "/") {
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
export async function scrollTo(page: Page, top: number) {
  const ended = page.evaluate(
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
  // o Chrome às vezes não avisa quando a altura da página muda no meio da rolagem
  await Promise.race([ended, page.waitForTimeout(3000)]);
}

/** Onde estão os pés e qual é o piso visível logo abaixo deles. */
export const probe = (page: Page) =>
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

export const STANDING = ["idle", "walk", "land"];
