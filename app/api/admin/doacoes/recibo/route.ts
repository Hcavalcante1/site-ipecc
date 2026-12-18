import { NextResponse } from "next/server";
import { requireMestreSession } from "@/lib/auth/adminSession";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { moeda } from "@/lib/doacoes/modelo";

export const dynamic = "force-dynamic";
const escape = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ( ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
} as Record<string, string>)[c] || c));

export async function GET(req: Request) {
  const auth = await requireMestreSession();
  if (auth.ok === false) return NextResponse.json({ error: auth.message }, { status: auth.status });
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^\d{1,25}$/.test(id)) return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  try {
    const { data, error } = await getSupabaseAdmin().from("ipecc_doacao_pagamentos")
      .select("id,valor_centavos,status,aprovado_em,ipecc_doacao_intencoes(campanha_id,frequencia,email)")
      .eq("id", id).maybeSingle();
    if (error || !data || data.status !== "approved" || Number(data.valor_centavos) <= 0)
      return NextResponse.json({ error: "Pagamento confirmado não encontrado." }, { status: 404 });
    const i = data.ipecc_doacao_intencoes as unknown as { campanha_id: string; frequencia: string; email: string } | null;
    const dataBR = data.aprovado_em ? new Date(data.aprovado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—";
    const html = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Comprovante IPECC</title>' +
      '<style>body{font:16px system-ui;color:#17324d;max-width:720px;margin:48px auto;padding:20px}h1{color:#092c60}p{line-height:1.6}@media print{button{display:none}}</style>' +
      '<h1>Comprovante de contribuição</h1><p>Instituto Paulista de Esporte, Cultura e Cidadania — IPECC<br>CNPJ 05.965.225/0001-04</p>' +
      '<p>Referência: ' + escape(id) + '<br>Data: ' + escape(dataBR) + '<br>Valor confirmado: ' + escape(moeda(Number(data.valor_centavos))) +
      '<br>Causa: ' + escape(i?.campanha_id) + '<br>E-mail informado: ' + escape(i?.email) + '</p>' +
      '<p>Comprovante informativo de contribuição registrada. Consulte o provedor para o comprovante da transação.</p>' +
      '<p>Use a opção de impressão do navegador para salvar em PDF.</p></html>';
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" } });
  } catch { return NextResponse.json({ error: "Falha ao gerar comprovante." }, { status: 503 }); }
}
