import assert from "node:assert/strict";
import { test } from "node:test";
import { next, type MascotEvent, type MascotState } from "../components/mascot/logic.ts";
import { airStep, arc, CONFIG, freeSpans, launch, pickCorner, pickSpot, placeBalloon, takeSteps, walkStep, type Body } from "../components/mascot/physics.ts";
import { CLICKS, pickClick, SPEECH, type SpeechKey } from "../components/mascot/speech.ts";

const VIEW = { w: 1366, h: 768, top: 76 };
const SIZE = { w: CONFIG.width, h: CONFIG.height };

/** Solta o corpo e devolve a posição final e o tempo até pousar. */
function drop(height: number, frameMs: number, frames = 1000) {
  let body: Body = { x: 100, y: 600 - height, vx: 0, vy: 0 };
  let acc = 0;
  for (let f = 1; f <= frames; f++) {
    const taken = takeSteps(acc, frameMs);
    acc = taken.acc;
    for (let i = 0; i < taken.steps; i++) {
      const result = airStep(body, 600);
      body = result.body;
      if (result.landed) return { body, ms: f * frameMs };
    }
  }
  return { body, ms: Infinity };
}

test("U1: parado + rolagem acima de 1500 px/s vira glide", () => {
  assert.equal(next("idle", { type: "scroll", speed: 1501 }), "glide");
  assert.equal(next("idle", { type: "scroll", speed: -1501 }), "glide");
  assert.equal(next("idle", { type: "scroll", speed: 1500 }), "idle");
});

test("U2: glide + rolagem para vira fall", () => {
  assert.equal(next("glide", { type: "scrollStop" }), "fall");
  assert.equal(next("idle", { type: "scrollStop" }), "idle");
});

test("U3: fall toca o chão, vira land e depois idle", () => {
  const land = next("fall", { type: "landed" });
  assert.equal(land, "land");
  assert.equal(next(land, { type: "landDone" }), "idle");
});

test("U9: queda de 160 px pousa em até 300 ms", () => {
  const { body, ms } = drop(CONFIG.dropHeight, 1000 / 60);
  assert.equal(body.y, 600);
  assert.ok(ms <= 300, `${ms} ms`);
});

test("U10: mesma queda a 30, 60 e 144 quadros por segundo", () => {
  const ends = [30, 60, 144].map((fps) => drop(CONFIG.dropHeight, 1000 / fps).body.y);
  for (const y of ends) assert.ok(Math.abs(y - ends[0]) <= 1);
  // e também no meio da queda, no mesmo instante (100 ms)
  const mid = [30, 60, 120].map((fps) => drop(CONFIG.dropHeight, 1000 / fps, fps / 10).body.y);
  for (const y of mid) assert.ok(Math.abs(y - mid[0]) <= 1, mid.join());
});

test("U11: quadro de 5 s não atravessa o chão", () => {
  assert.ok(takeSteps(0, 5000).steps * CONFIG.stepMs <= CONFIG.maxFrameMs + 1e-6);
  const { body } = drop(CONFIG.dropHeight, 5000);
  assert.equal(body.y, 600);
});

test("U12: superfície de 60 px de largura é ignorada", () => {
  const narrow = { l: 100, r: 160, t: 400 };
  assert.equal(pickSpot([narrow], 130, VIEW, SIZE, [])?.surface, null);
  const wide = { l: 100, r: 180, t: 400 };
  assert.equal(pickSpot([wide], 130, VIEW, SIZE, [])?.surface, wide);
});

test("piso sem espaço abaixo do menu é ignorado", () => {
  const close = { l: 100, r: 900, t: VIEW.top + SIZE.h - 1 };
  assert.equal(pickSpot([close], 300, VIEW, SIZE, [])?.surface, null);
});

test("destino: mais próximo na horizontal; em empate, o mais baixo", () => {
  const near = { l: 0, r: 300, t: 300 };
  const far = { l: 700, r: 1000, t: 500 };
  assert.equal(pickSpot([far, near], 100, VIEW, SIZE, [])?.surface, near);
  const below = { l: 0, r: 300, t: 500 };
  assert.equal(pickSpot([below, near], 100, VIEW, SIZE, [])?.surface, below);
  assert.equal(pickSpot([near, below], 100, VIEW, SIZE, [])?.surface, below);
});

test("zona proibida: desvia, e devolve null quando não há lugar", () => {
  const button = { l: 0, r: 300, t: 730, b: 760 };
  assert.deepEqual(freeSpans(0, 1366, 768, SIZE, [button]), [[300 + SIZE.w / 2, 1366 - SIZE.w / 2]]);
  assert.equal(pickSpot([], 100, VIEW, SIZE, [{ l: 0, r: 1366, t: 700, b: 760 }]), null);
});

test("andar: acelera, freia e para exatamente no destino", () => {
  let body: Body = { x: 0, y: 0, vx: 0, vy: 0 };
  let arrived = false;
  let top = 0;
  for (let i = 0; i < 600 && !arrived; i++) {
    ({ body, arrived } = walkStep(body, 200));
    top = Math.max(top, body.vx);
  }
  assert.ok(arrived);
  assert.equal(body.x, 200);
  assert.ok(top <= CONFIG.walkSpeed + 1e-6);
});

test("pulo: chega ao ponto pedido", () => {
  let body = launch({ x: 100, y: 500, vx: 0, vy: 0 }, { x: 220, y: 470 });
  let landed = false;
  for (let i = 0; i < 200 && !landed; i++) ({ body, landed } = airStep(body, 470));
  assert.ok(landed);
  assert.ok(Math.abs(body.x - 220) <= 4, String(body.x));
});

test("glide tem prioridade sobre todos os estados da base", () => {
  const all: MascotState[] = ["idle", "walk", "jump", "fall", "land", "build", "glide"];
  for (const s of all) assert.equal(next(s, { type: "scroll", speed: 5000 }), "glide");
  assert.equal(next("glide", { type: "build" }), "glide");
  assert.equal(next("fall", { type: "walk" }), "fall");
});

test("U8: escondido, só o evento de mostrar muda o estado", () => {
  const others: MascotEvent[] = [
    { type: "hide" },
    { type: "scroll", speed: 5000 },
    { type: "scrollStop" },
    { type: "floorLost" },
    { type: "noFloor" },
    { type: "landed" },
    { type: "landDone" },
    { type: "walk" },
    { type: "arrived" },
    { type: "jump" },
    { type: "apex" },
    { type: "build" },
    { type: "buildEnd" },
    { type: "watch" },
    { type: "blur" },
    { type: "point" },
    { type: "wave" },
    { type: "talk" },
    { type: "poke" },
    { type: "poseDone" },
    { type: "send" },
    { type: "sent" },
    { type: "failed" },
    { type: "delivered" },
    { type: "sleep" },
    { type: "wake" },
  ];
  for (const event of others) assert.equal(next("hidden", event), "hidden", event.type);
  assert.equal(next("hidden", { type: "show" }), "idle");
  const all: MascotState[] = ["idle", "walk", "jump", "fall", "glide", "land", "build"];
  for (const s of all) assert.equal(next(s, { type: "hide" }), "hidden", s);
});

test("parado: canto direito, senão o esquerdo, senão nenhum; fica onde está se puder", () => {
  const text = (l: number, r: number) => ({ l, r, t: 740, b: 760 });
  const right = VIEW.w - CONFIG.cornerGap - SIZE.w / 2;
  assert.equal(pickCorner(null, VIEW, SIZE, []), right);
  assert.equal(pickCorner(40, VIEW, SIZE, []), 40);
  assert.equal(pickCorner(right, VIEW, SIZE, [text(1000, 1366)]), CONFIG.cornerGap + SIZE.w / 2);
  assert.equal(pickCorner(right, VIEW, SIZE, [text(0, 1366)]), null);
});

test("U4: clique no mascote durante o envio não muda nada", () => {
  assert.equal(next("carry", { type: "poke" }), "carry");
  assert.equal(next("idle", { type: "poke" }), "talk");
});

test("U5: servidor confirma: entrega e depois comemora", () => {
  const sent = next("carry", { type: "sent" });
  assert.equal(sent, "deliver");
  assert.equal(next(sent, { type: "delivered" }), "celebrate");
  assert.equal(next("celebrate", { type: "poseDone" }), "idle");
});

test("U6: servidor recusa: triste, nunca comemora", () => {
  const failed = next("carry", { type: "failed" });
  assert.equal(failed, "sad");
  for (const type of ["delivered", "sent", "failed"] as const) assert.equal(next(failed, { type }), "sad");
  assert.equal(next(failed, { type: "poseDone" }), "idle");
  assert.equal(next(failed, { type: "send" }), "carry"); // nova tentativa
});

test("U7: fala automática enquanto a pessoa digita é descartada", () => {
  assert.equal(next("watch", { type: "talk" }), "watch");
  assert.equal(next("point", { type: "talk" }), "point");
});

test("envio: espera o pouso, e nada de prioridade menor interrompe", () => {
  for (const s of ["glide", "fall", "land", "jump"] as const) assert.equal(next(s, { type: "send" }), s);
  for (const s of ["idle", "walk", "watch", "point", "build", "talk"] as const) assert.equal(next(s, { type: "send" }), "carry");
  for (const s of ["carry", "deliver", "celebrate", "sad"] as const) {
    assert.equal(next(s, { type: "scroll", speed: 9000 }), s);
    assert.equal(next(s, { type: "floorLost" }), s);
    assert.equal(next(s, { type: "noFloor" }), s);
    assert.equal(next(s, { type: "watch" }), s);
  }
});

test("voo: começa e termina nos pontos pedidos, em curva", () => {
  const from = { x: 100, y: 500 };
  const to = { x: 900, y: 400 };
  assert.deepEqual(arc(from, to, 0), from);
  assert.deepEqual(arc(from, to, 1), to);
  assert.ok(arc(from, to, 0.5).y < 400);
});

test("balão: dentro da tela, fora das zonas, ou nenhum", () => {
  const box = { w: 180, h: 34 };
  const at = placeBalloon({ x: 1340, y: 768 }, SIZE, box, VIEW, [])!;
  assert.ok(at.x + box.w <= VIEW.w && at.y + box.h <= 768 - SIZE.h);
  const text = { l: 0, r: 1366, t: 660, b: 715 };
  const side = placeBalloon({ x: 700, y: 768 }, SIZE, box, VIEW, [text])!;
  assert.ok(side.y >= 715 || side.y + box.h <= 660);
  assert.equal(placeBalloon({ x: 700, y: 768 }, SIZE, box, VIEW, [{ l: 0, r: 1366, t: 76, b: 768 }]), null);
});

test("U13: duas falas de clique seguidas nunca são iguais", () => {
  let previous: SpeechKey | null = null;
  const seen = new Set<SpeechKey>();
  for (let i = 0; i < 2000; i++) {
    const now = pickClick(previous, Math.random());
    assert.notEqual(now, previous);
    seen.add((previous = now));
  }
  assert.equal(seen.size, CLICKS.length);
  for (const edge of [0, 0.999999, 1]) assert.ok(CLICKS.includes(pickClick("click1", edge) as (typeof CLICKS)[number]));
});

test("U14: toda fala tem PT e EN, com até 8 palavras", () => {
  for (const [key, text] of Object.entries(SPEECH))
    for (const lang of ["pt", "en"] as const) {
      const words = text[lang].trim().split(/\s+/);
      assert.ok(text[lang].trim().length > 0 && words.length <= 8, `${key} ${lang}: ${words.length}`);
    }
});

test("sono: só parado, e o clique vence fala automática e montagem", () => {
  assert.equal(next("idle", { type: "sleep" }), "sleep");
  for (const s of ["walk", "watch", "carry", "build", "talk"] as const) assert.equal(next(s, { type: "sleep" }), s);
  assert.equal(next("sleep", { type: "wake" }), "idle");
  assert.equal(next("sleep", { type: "scroll", speed: 9000 }), "glide");
  for (const s of ["build", "wave", "sleep"] as const) assert.equal(next(s, { type: "poke" }), "talk");
  for (const s of ["watch", "point", "fall"] as const) assert.equal(next(s, { type: "poke" }), s);
});
