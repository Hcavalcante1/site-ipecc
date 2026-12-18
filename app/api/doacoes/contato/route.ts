import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { limitarSolicitacao, validarEmail, origemDoacoes } from "@/lib/doacoes/servidor";

export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== origemDoacoes()) return NextResponse.json({ error: "Origem inválida." }, { status: 403 });
    const raw = await req.text();
    if (raw.length > 4096) return NextResponse.json({ error: "Mensagem muito longa." }, { status: 400 });
    let b;
    try { b = JSON.parse(raw); } catch { return NextResponse.json({ error: "Dados inválidos." }, { status: 400 }); }
    if (!b || !["empresa", "materiais"].includes(b.tipo) || !validarEmail(b.email) ||
      typeof b.nome !== "string" || b.nome.trim().length < 2 || b.nome.length > 120 ||
      typeof b.mensagem !== "string" || b.mensagem.trim().length < 10 || b.mensagem.length > 1500 ||
      b.consentimento !== true) {
      return NextResponse.json({ error: "Confira os campos e a autorização de contato." }, { status: 400 });
    }
    if (!(await limitarSolicitacao())) return NextResponse.json({ error: "Tente novamente mais tarde." }, { status: 429 });
    const { error } = await getSupabaseAdmin().from("ipecc_doacao_contatos").insert({
      tipo: b.tipo, nome: b.nome.trim(), email: b.email.trim().toLowerCase(), mensagem: b.mensagem.trim(),
    });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Não foi possível enviar. Tente novamente mais tarde." }, { status: 503 });
  }
}
