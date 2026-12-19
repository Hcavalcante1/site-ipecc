"use client";

import { useState } from "react";
import styles from "./doe.module.css";

export default function PixCaixa({ pix }: { pix: { chave: string; copiaCola: string; qr: string | null } | null }) {
  const [mensagem, setMensagem] = useState("");
  async function copiar() {
    if (!pix) return;
    try {
      await navigator.clipboard.writeText(pix.copiaCola);
      setMensagem("Código Pix copiado.");
    } catch {
      setMensagem("Selecione e copie o código no campo abaixo.");
    }
  }
  return <section className={styles.section} id="pix-caixa">
    <p className={styles.kicker}>CAIXA · Pix institucional</p>
    <h2>Contribua por Pix</h2>
    {pix ? <div className={styles.pixCard}>
      {/* Imagem gerada localmente a partir do BR Code institucional. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pix.qr && <img src={pix.qr} width={240} height={240} alt="QR Code Pix do IPECC" />}
      <div>
        <h3>Pix direto para o IPECC</h3>
        <p>Chave CNPJ 05.965.225/0001-04 · CAIXA</p>
        <p>{pix.qr ? "Leia o QR Code no aplicativo do seu banco ou copie o código." : "Copie o código Pix para usar no aplicativo do seu banco."} Confira o nome do recebedor antes de confirmar.</p>
        <button type="button" className={styles.primary} onClick={() => void copiar()}>Copiar Pix</button>
        <p role="status">{mensagem}</p>
        {mensagem.startsWith("Selecione") && <textarea readOnly value={pix.copiaCola} aria-label="Código Pix para copiar" />}
        <small>Contribuição livre ao Instituto. A confirmação é feita pela equipe no extrato da CAIXA.</small>
      </div>
    </div> : <p>O Pix direto pela CAIXA estará disponível após a confirmação do cadastro da chave institucional.</p>}
  </section>;
}
