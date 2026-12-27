/** Dados do site. */

import type { BrandIcon } from "@/components/ui/brand-icons";

export interface SocialLink {
  icon: BrandIcon;
  label: string;
  href: string;
}

export const SITE = {
  title: "Portfólio Dev",
  description:
    "Portfólio de desenvolvedor de software — backend, frontend e testes.",
  /** Nome exibido no recibo de envio do formulário. */
  author: "Paulo Victor",
  /** Foto exibida no recibo de envio (arquivo em /public). */
  authorPhoto: "/paulo-avatar.webp",
  contactEmail: "paulovictorsantosvc@gmail.com",
  /** Ex.: "/cv.pdf" em /public; vazio oculta o botão. */
  cvUrl: "",
  socials: [
    { icon: "github", label: "GitHub", href: "https://github.com/PauloVictoSantos" },
    { icon: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/paulovictorcs/" },
    { icon: "gmail", label: "E-mail", href: "mailto:paulovictorsantosvc@gmail.com" },
  ] satisfies SocialLink[],
} as const;
