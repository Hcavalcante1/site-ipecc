import "server-only";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CNPJ_IPECC_PIX, gerarPixCaixa } from "./pixCaixa";
import { PIX_CAIXA_QR_PNG, PIX_CAIXA_QR_SHA256 } from "./pixCaixaQr";

type PixPublico = { chave: string; copiaCola: string; qr: string | null };
type DiagnosticoPix = {
  pix: PixPublico | null;
  motivo: "disponivel" | "sem_qr" | "sem_registro" | "desativado" | "sem_confirmacao" | "chave_divergente" | "consulta_indisponivel" | "configuracao_servidor";
};

export async function diagnosticarPixCaixa(): Promise<DiagnosticoPix> {
  try {
    let db;
    try { db = getSupabaseAdmin(); }
    catch { return { pix: null, motivo: "configuracao_servidor" }; }
    const { data, error } = await db.from("ipecc_pix_caixa")
      .select("chave,ativo,confirmado_em").eq("id", "caixa").maybeSingle();
    if (error) return { pix: null, motivo: "consulta_indisponivel" };
    if (!data) return { pix: null, motivo: "sem_registro" };
    if (!data.ativo) return { pix: null, motivo: "desativado" };
    if (!data.confirmado_em) return { pix: null, motivo: "sem_confirmacao" };
    if (data.chave !== CNPJ_IPECC_PIX) return { pix: null, motivo: "chave_divergente" };

    const copiaCola = gerarPixCaixa();
    const hash = createHash("sha256").update(copiaCola).digest("hex");
    const qr = hash === PIX_CAIXA_QR_SHA256 ? PIX_CAIXA_QR_PNG : null;
    return { pix: { chave: CNPJ_IPECC_PIX, copiaCola, qr }, motivo: qr ? "disponivel" : "sem_qr" };
  } catch {
    return { pix: null, motivo: "consulta_indisponivel" };
  }
}

export async function obterPixCaixaPublico(): Promise<PixPublico | null> {
  return (await diagnosticarPixCaixa()).pix;
}
