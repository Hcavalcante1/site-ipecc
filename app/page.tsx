import Link from "next/link";
import styles from "./doe/doe.module.css";
import type { Metadata } from "next";
import ApresentacaoLanding from "@/components/public/ApresentacaoLanding";
import { LANDING_CHAMADA } from "@/lib/landing/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `IPECC | ${LANDING_CHAMADA} — Projetos e Parcerias em São Paulo`,
  description:
    "Instituto IPECC: educação, esporte, cultura e cidadania em São Paulo. Editais, propostas com checklist documental e transparência ativa.",
  keywords: [
    "IPECC",
    "instituto educação esporte cultura cidadania",
    "projetos sociais São Paulo",
    "editais OSC",
    "envio de propostas",
    "transparência institucional",
    "parcerias públicas",
    "Valer Mais",
    "oficinas educação cidadã",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "IPECC — Impacto social em São Paulo",
    description:
      "Parcerias, editais e projetos de educação, cultura e cidadania. Conheça o IPECC.",
    url: "/",
    type: "website",
    locale: "pt_BR",
    images: [
      {
        url: "/media/seo/og-image.jpg",
        width: 1200,
        height: 630,
        alt: `IPECC — ${LANDING_CHAMADA}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `IPECC | ${LANDING_CHAMADA}`,
    description:
      "Parcerias, editais e projetos de educação, cultura e cidadania. Conheça o IPECC.",
    images: ["/media/seo/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function HomePage() {
  return <>
    <ApresentacaoLanding />
    <section className={styles.homeCall}>
      <div>
        <p className={styles.kicker}>Apoie o IPECC</p>
        <h2>Faça parte das nossas ações</h2>
        <p>Conheça as causas e escolha como contribuir.</p>
      </div>
      <Link className={styles.primary} href="/doe">Conhecer doações <span aria-hidden>→</span></Link>
    </section>
  </>;
}
