import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { validarContribuicao } from "@/lib/doacoes/modelo";
import { checkoutDisponivel, limitarSolicitacao, validarEmail, mpApi, origemDoacoes, urlCheckoutValida } from "@/lib/doacoes/servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!checkoutDisponivel()) return NextResponse.json({ error: "Recebimentos ainda não configurados." }, { status: 503 });
  try {
    const raw = await req.text();
    if (raw.length > 2048) return NextResponse.json({ error: "Solicitação inválida." }, { status: 400 });
    let body;
    try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Solicitação inválida." }, { status: 400 }); }
    if (!body || !validarContribuicao(body.valor_centavos, body.frequencia) ||
      !validarEmail(body.email) || typeof body.campanha_id !== "string" ||
      !/^[a-z0-9-]{1,80}$/.test(body.campanha_id)) {
      return NextResponse.json({ error: "Confira a causa, o valor e o e-mail." }, { status: 400 });
    }
    const origem = origemDoacoes();
    const origin = req.headers.get("origin");
    if (origin && origin !== origem) return NextResponse.json({ error: "Origem inválida." }, { status: 403 });
    if (!(await limitarSolicitacao())) return NextResponse.json({ error: "Tente novamente mais tarde." }, { status: 429 });
    const db = getSupabaseAdmin();
    const { data: campanha, error: ce } = await db.from("ipecc_campanhas_doacao")
      .select("id,titulo").eq("id", body.campanha_id).eq("publicada", true).maybeSingle();
    if (ce || !campanha) return NextResponse.json({ error: "Campanha indisponível." }, { status: 404 });
    const { data: intencao, error } = await db.from("ipecc_doacao_intencoes").insert({
      campanha_id: campanha.id, valor_centavos: body.valor_centavos,
      frequencia: body.frequencia, email: body.email.trim().toLowerCase(),
    }).select("id").single();
    if (error || !intencao) throw new Error("Falha ao registrar contribuição");
    const valor = body.valor_centavos / 100;
    try {
      let result;
      if (body.frequencia === "mensal") {
        result = await mpApi("/preapproval", { method: "POST", body: JSON.stringify({
          reason: ("IPECC - " + campanha.titulo).slice(0, 60),
          external_reference: intencao.id, payer_email: body.email.trim(),
          auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: valor, currency_id: "BRL" },
          back_url: origem + "/doe/retorno", status: "pending",
        }) });
      } else {
        result = await mpApi("/checkout/preferences", { method: "POST", body: JSON.stringify({
          items: [{ id: campanha.id, title: "Doação IPECC - " + campanha.titulo, quantity: 1, currency_id: "BRL", unit_price: valor }],
          payer: { email: body.email.trim() }, external_reference: intencao.id,
          notification_url: origem + "/api/doacoes/webhook",
          back_urls: { success: origem + "/doe/retorno", pending: origem + "/doe/retorno", failure: origem + "/doe/retorno" },
          auto_return: "approved",
        }) });
      }
      const url = body.frequencia === "mensal" ? result.init_point : result.init_point;
      if (!urlCheckoutValida(url) || !result.id) throw new Error("Resposta inválida");
      const saved = await db.from("ipecc_doacao_intencoes").update({
        provedor_id: String(result.id), status: "checkout_criado",
      }).eq("id", intencao.id);
      if (saved.error) throw new Error("Falha ao registrar checkout");
      return NextResponse.json({ url });
    } catch {
      await db.from("ipecc_doacao_intencoes").update({ status: "erro_checkout" }).eq("id", intencao.id);
      throw new Error("Falha ao iniciar checkout");
    }
  } catch {
    return NextResponse.json({ error: "Não foi possível iniciar a doação. Tente novamente mais tarde." }, { status: 503 });
  }
}
