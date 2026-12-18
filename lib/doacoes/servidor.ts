import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CAMPANHAS_INICIAIS, type Campanha } from "./modelo";

export function checkoutDisponivel() {
  return process.env.DOACOES_HABILITADAS === "true" &&
    !!process.env.DOACOES_MP_ACCESS_TOKEN && !!process.env.DOACOES_MP_WEBHOOK_SECRET &&
    !!process.env.DOACOES_MP_COLLECTOR_ID && !!process.env.DOACOES_RATE_LIMIT_SECRET;
}

export async function listarCampanhasPublicas(): Promise<Campanha[]> {
  try {
    const db = getSupabaseAdmin();
    const [{ data, error }, totais] = await Promise.all([
      db.from("ipecc_campanhas_doacao").select("*").eq("publicada", true).order("ordem"),
      db.rpc("ipecc_doacao_totais"),
    ]);
    if (error || !data) return CAMPANHAS_INICIAIS;
    const mapa = new Map<string, number>((totais.data || []).map((t: { campanha_id: string; total_centavos: number }): [string, number] => [t.campanha_id, Number(t.total_centavos)]));
    return data.map((c) => ({
      ...c, meta_centavos: totais.error || c.meta_centavos == null ? null : Number(c.meta_centavos),
      custo_unidade_centavos: c.custo_unidade_centavos == null ? null : Number(c.custo_unidade_centavos),
      arrecadado_centavos: mapa.get(c.id) || 0,
    })) as Campanha[];
  } catch {
    return CAMPANHAS_INICIAIS;
  }
}

export async function limitarSolicitacao() {
  const secret = process.env.DOACOES_RATE_LIMIT_SECRET;
  if (!secret) return false;
  const h = headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim();
  if (!ip) return false;
  const chave = createHmac("sha256", secret).update(ip).digest("hex");
  const { data, error } = await getSupabaseAdmin().rpc("ipecc_doacao_limitar", { p_chave: chave });
  return !error && data === true;
}

export function validarEmail(email: unknown): email is string {
  return typeof email === "string" && email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}


export async function mpApi(path: string, init?: RequestInit) {
  const token = process.env.DOACOES_MP_ACCESS_TOKEN;
  if (!token) throw new Error("Provedor indisponível");
  const res = await fetch("https://api.mercadopago.com" + path, {
    ...init, cache: "no-store",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", ...init?.headers },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error("Falha no provedor de pagamento");
  return res.json();
}

export function urlCheckoutValida(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && ["mercadopago.com.br", "mercadopago.com"].some(
      (d) => u.hostname === d || u.hostname.endsWith("." + d)
    ) && !u.username && !u.password;
  } catch { return false; }
}

export function origemDoacoes() {
  const u = new URL(process.env.DOACOES_SITE_URL || "https://www.ipecc.org.br");
  if (u.protocol !== "https:" || u.username || u.password) throw new Error("URL inválida");
  return u.origin;
}

export function pertenceAoRecebedor(id: unknown) {
  return !!process.env.DOACOES_MP_COLLECTOR_ID && String(id) === process.env.DOACOES_MP_COLLECTOR_ID;
}

export const UUID_DOACAO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
