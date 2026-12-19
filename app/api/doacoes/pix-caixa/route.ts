import { diagnosticarPixCaixa } from "@/lib/doacoes/pixCaixaServidor";
import { respostaPixPublico } from "@/lib/doacoes/pixCaixaHttp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  return respostaPixPublico(await diagnosticarPixCaixa());
}
