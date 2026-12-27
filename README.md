# Portfólio — Next.js

Portfólio one-page convertido do design HTML original (`design-reference.html`, fonte da verdade) para Next.js App Router, fiel ao layout, aos tokens e às interações: Swarm Rebuild nos mockups, pirâmide de skills com o boneco arremessador, mascote livre que anda pela página, compare slider e avião de papel no envio.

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
| `NEXT_PUBLIC_SITE_URL` | metadata/Open Graph | não (padrão localhost) |
| `RESEND_API_KEY` | envio do formulário via Resend | **sim** — sem ela o formulário mostra erro |
| `CONTACT_TO_EMAIL` | destino das mensagens | não (padrão: `contactEmail` em `content/site.ts`) |
| `CONTACT_FROM_EMAIL` | remetente verificado no Resend | não |

A integração de e-mail fica isolada em `lib/email.ts` (ponto único).

## Personalizar

- `content/site.ts` — nome, foto do recibo, e-mail, redes, URL do CV (coloque `cv.pdf` em `public/`).
- `content/projects.ts` — projetos (descrições, stacks, links, capturas).
- `content/skills.ts` — skills, camadas e textos.
- `lib/i18n.tsx` — todos os textos PT/EN.
- `public/paulo.webp` — foto do hero; `public/paulo-avatar.webp` — foto do recibo.

## Arquitetura

```
app/layout.tsx            fonte (next/font Noto Sans), metadata, script de tema
app/page.tsx              composição das seções (Server Component)
app/actions/contact.ts    Server Action do formulário de contato
app/globals.css           tokens e CSS do design portados integralmente
lib/gsap.ts               registro único de plugins + 3 eases do projeto
lib/email.ts              ponto único de integração de e-mail (Resend via fetch)
lib/i18n.tsx              PT/EN (external store + useSyncExternalStore)
components/sections/      uma por seção do design
components/interactions/  swarm-rebuild, pirâmide, mascote, reveal,
                          compare-slider e paper-plane-send*
components/ui/            gooey-input (fornecido), ícones, sprite, toaster
content/                  dados tipados (projetos, skills, site)
```

\* `compare-slider` e `paper-plane-send` são equivalentes próprios dos componentes
Aceternity Pro (o registry exige `ACETERNITY_PRO_TOKEN`, não configurado), com o
visual do design; podem ser trocados pelos originais depois sem mudar as seções.

## Animações e acessibilidade

- GSAP + ScrollTrigger para tudo ligado ao scroll (reveals e stack dos projetos);
  `useGSAP` com `scope` garante a limpeza.
- `prefers-reduced-motion`: sem scrub, fades curtos, mascote/swarm desativados.
- `ScrollTrigger.refresh()` após fontes e `load`.
- Skip link, navegação completa por teclado, `aria-live` nos status do formulário,
  labels reais, foco visível em tudo.
