import { NextResponse } from "next/server";
import { verificarAssinatura } from "@/lib/doacoes/assinatura";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { mpApi, pertenceAoRecebedor, UUID_DOACAO } from "@/lib/doacoes/servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("data.id") || "";
  const tipo = url.searchParams.get("type") || url.searchParams.get("topic") || "";
  if (!verificarAssinatura(id, req.headers.get("x-request-id"), req.headers.get("x-signature"), process.env.DOACOES_MP_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }
  if (!["payment", "subscription_preapproval", "subscription_authorized_payment"].includes(tipo)) {
    return NextResponse.json({ ok: true });
  }
  try {
    const db = getSupabaseAdmin();
    let referencia: string | null = null;
    let assinaturaId: string | null = null;
    let pagamentoId: string | null = null;
    if (tipo === "subscription_preapproval") assinaturaId = id;
    else if (tipo === "subscription_authorized_payment") {
      const fatura = await mpApi("/authorized_payments/" + encodeURIComponent(id));
      assinaturaId = fatura.preapproval_id ? String(fatura.preapproval_id) : null;
      pagamentoId = fatura.payment?.id ? String(fatura.payment.id) : null;
      if (!assinaturaId) throw new Error("Fatura sem assinatura");
    } else pagamentoId = id;

    if (assinaturaId) {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(assinaturaId)) throw new Error("ID inválido");
      const assinatura = await mpApi("/preapproval/" + encodeURIComponent(assinaturaId));
      if (!pertenceAoRecebedor(assinatura.collector_id)) return NextResponse.json({ ok: true });
      referencia = String(assinatura.external_reference || "");
      if (!UUID_DOACAO.test(referencia)) return NextResponse.json({ ok: true });
      const { data: intencao, error } = await db.from("ipecc_doacao_intencoes")
        .select("id,frequencia,provedor_id").eq("id", referencia).maybeSingle();
      if (error) throw error;
      if (!intencao || intencao.frequencia !== "mensal" || intencao.provedor_id !== assinaturaId) {
        return NextResponse.json({ ok: true });
      }
      const update = await db.from("ipecc_doacao_intencoes").update({
        status: "assinatura_" + String(assinatura.status).slice(0, 40),
      }).eq("id", referencia);
      if (update.error) throw update.error;
    }
    if (!pagamentoId) return NextResponse.json({ ok: true });
    if (!/^\d{1,25}$/.test(pagamentoId)) throw new Error("Pagamento inválido");
    const pagamento = await mpApi("/v1/payments/" + pagamentoId);
    if (!pertenceAoRecebedor(pagamento.collector_id) || pagamento.currency_id !== "BRL") {
      return NextResponse.json({ ok: true });
    }
    referencia = referencia || String(pagamento.external_reference || "");
    if (!UUID_DOACAO.test(referencia)) return NextResponse.json({ ok: true });
    const { data: intencao, error } = await db.from("ipecc_doacao_intencoes")
      .select("id,valor_centavos,frequencia").eq("id", referencia).maybeSingle();
    if (error) throw error;
    const valor = Math.round(Number(pagamento.transaction_amount) * 100);
    if (!intencao || !Number.isSafeInteger(valor) || valor !== Number(intencao.valor_centavos)) {
      return NextResponse.json({ ok: true });
    }
    const devolvido = Math.round(Number(pagamento.transaction_amount_refunded || 0) * 100);
    if (!Number.isSafeInteger(devolvido) || devolvido < 0 || devolvido > valor) throw new Error("Valor inválido");
    const status = String(pagamento.status).slice(0, 40);
    const saved = await db.from("ipecc_doacao_pagamentos").upsert({
      id: pagamentoId, intencao_id: referencia,
      valor_centavos: status === "approved" ? valor - devolvido : 0,
      status, aprovado_em: pagamento.date_approved || null, updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (saved.error) throw saved.error;
    if (intencao.frequencia === "unica") {
      const update = await db.from("ipecc_doacao_intencoes").update({ status: "pagamento_" + status }).eq("id", referencia);
      if (update.error) throw update.error;
    }
    return NextResponse.json({ ok: true });
  } catch {
    // Resposta não-2xx permite nova tentativa pelo provedor.
    return NextResponse.json({ error: "Falha ao conciliar pagamento." }, { status: 503 });
  }
}
