import type { Metadata } from "next";
import { listarCampanhasPublicas, checkoutDisponivel } from "@/lib/doacoes/servidor";
import DoacoesExperiencia from "./DoacoesExperiencia";
import styles from "./doe.module.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = {
  title: "Faça uma doação | IPECC",
  description: "Apoie esporte, cultura, educação e cidadania com uma contribuição ao Instituto Paulista de Esporte, Cultura e Cidadania.",
  alternates: { canonical: "/doe" },
};

export default async function DoePage() {
  const campanhas = await listarCampanhasPublicas();
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="doe-titulo">
        <div className={styles.heroInner}>
          <div className={styles.eyebrow}><span /> IPECC · Apoio à instituição</div>
          <h1 id="doe-titulo">Sua contribuição abre caminhos.</h1>
          <p>Ajude a ampliar o acesso ao esporte, à cultura e à educação em Suzano e na região.</p>
          <div className={styles.heroActions}>
            <a className={styles.primary} href="#contribuir">Quero contribuir <span aria-hidden>→</span></a>
            <a className={styles.ghost} href="#causas">Conhecer as causas</a>
          </div>
        </div>
      </section>
      <DoacoesExperiencia campanhas={campanhas} habilitadas={checkoutDisponivel()} />
    </div>
  );
}
