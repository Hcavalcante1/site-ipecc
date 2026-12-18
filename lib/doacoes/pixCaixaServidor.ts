import "server-only";
import * as QRCode from "qrcode";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CNPJ_IPECC_PIX, gerarPixCaixa } from "./pixCaixa";

export async function obterPixCaixaPublico(): Promise<{ chave: string; copiaCola: string; qr: string } | null> {
  try {
    const { data, error } = await getSupabaseAdmin().from("ipecc_pix_caixa")
      .select("chave,ativo,confirmado_em").eq("id", "caixa").maybeSingle();
    if (error || !data?.ativo || !data.confirmado_em || data.chave !== CNPJ_IPECC_PIX) return null;
    const copiaCola = gerarPixCaixa();
    const qr = await QRCode.toDataURL(copiaCola, { errorCorrectionLevel: "M", margin: 3, width: 320 });
    return { chave: CNPJ_IPECC_PIX, copiaCola, qr };
  } catch {
    return null;
  }
}
