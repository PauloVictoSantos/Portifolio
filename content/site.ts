/** Dados do site. */

import type { BrandIcon } from "@/components/ui/brand-icons";

export interface SocialLink {
  icon: BrandIcon;
  label: string;
  href: string;
}

export const SITE = {
  /** Endereço público, usado no Google e nas prévias de link. */
  url: "https://portfolio-five-sigma-v3ehwphy3z.vercel.app",
  title: "Paulo Victor | Desenvolvedor Full Stack em Manaus",
  description:
    "Paulo Victor, desenvolvedor full stack júnior em Manaus. Crio aplicações web do banco de dados à tela, com Next.js, Node.js e TypeScript.",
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
