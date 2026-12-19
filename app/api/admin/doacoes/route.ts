import { NextResponse } from "next/server";
import { requireMestreSession } from "@/lib/auth/adminSession";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { diagnosticarPixCaixa } from "@/lib/doacoes/pixCaixaServidor";
import { CNPJ_IPECC_PIX } from "@/lib/doacoes/pixCaixa";
import { IMAGENS_DOACOES } from "@/lib/doacoes/modelo";
import { checkoutDisponivel, UUID_DOACAO } from "@/lib/doacoes/servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireMestreSession();
  if (auth.ok === false) return NextResponse.json({ error: auth.message }, { status: auth.status });
  try {
    const db = getSupabaseAdmin();
    const [c, t, p, l, i, pix, diagnostico] = await Promise.all([
      db.from("ipecc_campanhas_doacao").select("*").order("ordem"),
      db.rpc("ipecc_doacao_totais"),
      db.from("ipecc_doacao_pagamentos").select("*,ipecc_doacao_intencoes(campanha_id,frequencia,email)").order("updated_at", { ascending: false }).limit(100),
      db.from("ipecc_doacao_contatos").select("*").order("created_at", { ascending: false }).limit(100),
      db.from("ipecc_doacao_intencoes").select("id,campanha_id,frequencia,status,created_at").eq("frequencia", "mensal").order("created_at", { ascending: false }).limit(100),
      db.from("ipecc_pix_caixa").select("chave,ativo,confirmado_em").eq("id", "caixa").single(),
      diagnosticarPixCaixa(),
    ]);
    if ([c,t,p,l,i,pix].some((r) => r.error)) throw new Error("Falha no banco");
    return NextResponse.json({ campanhas: c.data, totais: t.data, pagamentos: p.data,
      contatos: l.data, recorrencias: i.data, pix: pix.data, diagnosticoPix: diagnostico.motivo, habilitadas: checkoutDisponivel() });
  } catch {
    return NextResponse.json({ error: "Não foi possível carregar. Confira a instalação do módulo no banco." }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const auth = await requireMestreSession();
  if (auth.ok === false) return NextResponse.json({ error: auth.message }, { status: auth.status });
  try {
    const raw = await req.text();
    if (raw.length > 6000) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
    let b;
    try { b = JSON.parse(raw); } catch { return NextResponse.json({ error: "Dados inválidos." }, { status: 400 }); }
    const db = getSupabaseAdmin();
    if (b?.acao === "pix_caixa" && typeof b.ativo === "boolean" && (!b.ativo || b.confirmado === true)) {
      const agora = new Date().toISOString();
      const { data, error } = await db.from("ipecc_pix_caixa").update({
        ativo: b.ativo, confirmado_em: b.ativo ? agora : null,
        confirmado_por: b.ativo ? auth.userId : null, updated_at: agora,
      }).eq("id", "caixa").eq("chave", CNPJ_IPECC_PIX).select("id").single();
      if (error || !data) throw new Error("Falha ao atualizar Pix");
    } else if (b?.acao === "contato" && typeof b.id === "string" && UUID_DOACAO.test(b.id) && typeof b.atendido === "boolean") {
      const { error } = await db.from("ipecc_doacao_contatos").update({ atendido: b.atendido }).eq("id", b.id);
      if (error) throw error;
    } else if (b?.acao === "campanha" && typeof b.id === "string" && /^[a-z0-9-]{1,80}$/.test(b.id) &&
      typeof b.titulo === "string" && b.titulo.trim().length > 0 && b.titulo.length <= 120 &&
      typeof b.descricao === "string" && b.descricao.length <= 1200 &&
      IMAGENS_DOACOES.includes(b.imagem) && typeof b.publicada === "boolean" &&
      Number.isSafeInteger(b.ordem) && b.ordem >= 0 && b.ordem <= 9999 &&
      (b.meta_centavos == null || (Number.isSafeInteger(b.meta_centavos) && b.meta_centavos > 0 && b.meta_centavos <= 10000000000)) &&
      (b.custo_unidade_centavos == null || (Number.isSafeInteger(b.custo_unidade_centavos) && b.custo_unidade_centavos > 0 && b.custo_unidade_centavos <= 100000000)) &&
      (b.unidade == null || (typeof b.unidade === "string" && b.unidade.length <= 100)) &&
      (!!b.unidade === (b.custo_unidade_centavos != null))) {
      const { error } = await db.from("ipecc_campanhas_doacao").upsert({
        id: b.id, titulo: b.titulo.trim(), descricao: b.descricao.trim(), imagem: b.imagem,
        publicada: b.publicada, ordem: b.ordem, meta_centavos: b.meta_centavos ?? null,
        unidade: b.unidade?.trim() || null, custo_unidade_centavos: b.custo_unidade_centavos ?? null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
      if (error) throw error;
    } else return NextResponse.json({ error: "Dados inválidos. Confira os campos da campanha." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Não foi possível salvar." }, { status: 503 });
  }
}
