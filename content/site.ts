/** Dados do site — troque aqui pelos seus dados reais. */

export interface SocialLink {
  mono: string;
  label: string;
  href: string;
}

export const SITE = {
  title: "Portfólio Dev",
  description:
    "Portfólio de desenvolvedor de software — backend, frontend e testes.",
  /** Nome exibido no recibo de envio do formulário. */
  author: "Seu Nome",
  /** Foto exibida no recibo de envio (arquivo em /public). */
  authorPhoto: "/portrait.webp",
  contactEmail: "seu@email.com",
  /** Ex.: "/cv.pdf" em /public; vazio mostra aviso. */
  cvUrl: "",
  socials: [
    { mono: "GH", label: "GitHub", href: "#" },
    { mono: "IN", label: "LinkedIn", href: "#" },
    { mono: "@", label: "E-mail", href: "mailto:seu@email.com" },
  ] satisfies SocialLink[],
} as const;
