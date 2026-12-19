import "server-only";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CNPJ_IPECC_PIX, gerarPixCaixa } from "./pixCaixa";
import { PIX_CAIXA_QR_PNG, PIX_CAIXA_QR_SHA256 } from "./pixCaixaQr";

export async function obterPixCaixaPublico(): Promise<{
  chave: string; copiaCola: string; qr: string | null;
} | null> {
  try {
    const { data, error } = await getSupabaseAdmin().from("ipecc_pix_caixa")
      .select("chave,ativo,confirmado_em").eq("id", "caixa").maybeSingle();
    if (error) {
      console.error("[pix-caixa] Falha na consulta da configuração.");
      return null;
    }
    if (!data?.ativo || !data.confirmado_em || data.chave !== CNPJ_IPECC_PIX) return null;

    const copiaCola = gerarPixCaixa();
    // Nunca exibir um QR desatualizado se o código Pix mudar.
    const hash = createHash("sha256").update(copiaCola).digest("hex");
    const qr = hash === PIX_CAIXA_QR_SHA256 ? PIX_CAIXA_QR_PNG : null;
    if (!qr) console.error("[pix-caixa] QR precisa ser atualizado para o código vigente.");
    return { chave: CNPJ_IPECC_PIX, copiaCola, qr };
  } catch {
    console.error("[pix-caixa] Falha ao carregar configuração.");
    return null;
  }
}
