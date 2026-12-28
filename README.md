# Portfólio — Next.js

Portfólio one-page em Next.js (App Router) e Tailwind CSS, com pirâmide de skills montada pelo boneco, mascote que anda pela página e avião de papel no envio do formulário. O ponto de partida visual foi `design-reference.html`.

## Rodar

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de produção
npm start       # servir o build
npm run lint    # ESLint
npx tsc --noEmit
```

## Variáveis de ambiente

Defina em `.env.local` (e no painel da Vercel):

| Variável | Para quê | Obrigatória? |
| --- | --- | --- |
| `RESEND_API_KEY` | envio do formulário via Resend | **sim** — sem ela o formulário mostra erro |
| `CONTACT_TO_EMAIL` | destino das mensagens | não (padrão: `contactEmail` em `content/site.ts`) |
| `CONTACT_FROM_EMAIL` | remetente verificado no Resend | não |

A integração de e-mail fica isolada em `lib/email.ts` (ponto único).

## Personalizar

- `content/site.ts` — endereço do site (`url`), nome, foto do recibo, e-mail, redes, URL do CV (coloque `cv.pdf` em `public/`).
- `content/projects.ts` — projetos (textos, tecnologias, links, capturas em `public/projetos/`).
- `content/skills.ts` — skills, camadas e textos.
- `lib/i18n.tsx` — todos os textos PT/EN.
- `public/paulo-hero.webp` — foto do hero (preto e branco e com o topo suavizado, feita a partir de `public/paulo.webp`); `public/paulo-avatar.webp` — foto do recibo.

## Arquitetura

```
app/layout.tsx            fonte (next/font Noto Sans), metadata, script de tema
app/page.tsx              composição das seções (Server Component)
app/actions/contact.ts    Server Action do formulário de contato
app/globals.css           tema do Tailwind (tokens), estilos base e mascote
lib/gsap.ts               registro único de plugins + 3 eases do projeto
lib/email.ts              ponto único de integração de e-mail (Resend via fetch)
lib/i18n.tsx              PT/EN (external store + useSyncExternalStore)
components/sections/      uma por seção do design
components/mascot/        lógica, física e desenho do mascote (depuração: ?mascote=debug)
components/interactions/  pirâmide, reveal e paper-plane-send*
components/ui/            styles.ts (classes repetidas), ícones, sprite, toaster...
content/                  dados tipados (projetos, skills, site)
```

\* `paper-plane-send` é um equivalente próprio do componente
Aceternity Pro (o registry exige `ACETERNITY_PRO_TOKEN`, não configurado), com o
visual do design; pode ser trocado pelo original depois sem mudar as seções.

## Animações e acessibilidade

- GSAP + ScrollTrigger para tudo ligado ao scroll (entrada das seções e pilha dos projetos);
  `useGSAP` com `scope` garante a limpeza.
- `prefers-reduced-motion`: sem scrub, fades curtos, mascote parado em um canto livre e pirâmide já montada.
- Mascote: não recebe clique, some quando não há espaço livre e pode ser escondido por um botão no menu
  (escolha guardada em `localStorage`). No celular fica parado.
- Falas do mascote em `components/mascot/speech.ts` (PT e EN, até 8 palavras). As automáticas aparecem uma vez por visita.
- O formulário avisa o mascote por `lib/contact-link.ts` e nunca espera por ele: sucesso e erro são anunciados só pelo formulário.
- Testes: `npm test` (lógica e física) e `npm run build && npm run test:e2e` (navegador, sem enviar e-mail de verdade).
- `ScrollTrigger.refresh()` após fontes e `load`.
- Skip link, navegação completa por teclado, `aria-live` nos status do formulário,
  labels reais, foco visível em tudo.
