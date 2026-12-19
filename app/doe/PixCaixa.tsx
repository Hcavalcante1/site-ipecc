"use client";

import { useEffect, useState } from "react";
import { CNPJ_IPECC_PIX } from "@/lib/doacoes/pixCaixa";
import styles from "./doe.module.css";

type PixPublico = { chave: string; copiaCola: string; qr: string | null };

function pixValido(value: unknown): value is PixPublico {
  if (!value || typeof value !== "object") return false;
  const pix = value as Partial<PixPublico>;
  return pix.chave === CNPJ_IPECC_PIX && typeof pix.copiaCola === "string" &&
    pix.copiaCola.length > 0 && (pix.qr === null ||
      (typeof pix.qr === "string" && pix.qr.startsWith("data:image/png;base64,")));
}

export default function PixCaixa({ pix: pixInicial }: { pix: PixPublico | null }) {
  const [pixConsultado, setPixConsultado] = useState<PixPublico | null>(null);
  const [situacao, setSituacao] = useState<"carregando" | "indisponivel" | "erro">("carregando");
  const [tentativa, setTentativa] = useState(0);
  const [mensagem, setMensagem] = useState("");
  const pix = pixInicial ?? pixConsultado;

  useEffect(() => {
    if (pixInicial) return;
    const controle = new AbortController();
    async function consultar() {
      try {
        const resposta = await fetch("/api/doacoes/pix-caixa", {
          cache: "no-store", signal: controle.signal,
        });
        if (!resposta.ok) throw new Error("Consulta indisponível");
        const dados = await resposta.json();
        if (controle.signal.aborted) return;
        if (dados.pix === null) {
          setSituacao("indisponivel");
        } else if (pixValido(dados.pix)) {
          setPixConsultado(dados.pix);
        } else {
          setSituacao("erro");
        }
      } catch {
        if (!controle.signal.aborted) setSituacao("erro");
      }
    }
    void consultar();
    return () => controle.abort();
  }, [pixInicial, tentativa]);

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
    </div> : situacao === "carregando" ? <p role="status">Consultando o Pix institucional…</p> : <>
      <p role="status">{situacao === "erro" ? "Não foi possível consultar o Pix agora." : "O Pix direto pela CAIXA está indisponível no momento."}</p>
      <button type="button" className={styles.primary} onClick={() => {
        setSituacao("carregando"); setTentativa((n) => n + 1);
      }}>Consultar novamente</button>
    </>}
  </section>;
}
