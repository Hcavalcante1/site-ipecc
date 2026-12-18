import Link from "next/link";
import styles from "../doe.module.css";

export const metadata = { title: "Retorno da contribuição | IPECC", robots: { index: false, follow: false } };

export default function RetornoDoacao() {
  return <div className={styles.page}>
    <section className={styles.section}>
      <p className={styles.kicker}>IPECC · Contribuições</p>
      <h1>Obrigado pelo seu apoio</h1>
      <p>O processamento e a confirmação dependem do provedor de pagamento. Consulte o comprovante enviado pelo provedor ou fale com o IPECC se precisar de ajuda.</p>
      <div className={styles.heroActions}><Link className={styles.primary} href="/doe">Voltar às doações</Link></div>
    </section>
  </div>;
}
