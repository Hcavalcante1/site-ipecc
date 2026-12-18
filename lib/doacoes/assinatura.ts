import { createHmac, timingSafeEqual } from "node:crypto";

export function verificarAssinatura(id: string, requestId: string | null, signature: string | null, secret: string | undefined, agora = Date.now()) {
  if (!secret || !requestId || !signature || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) return false;
  const partes = Object.fromEntries(signature.split(",").map((p) => p.trim().split("=")));
  if (!/^\d{10,13}$/.test(partes.ts || "") || !/^[a-f0-9]{64}$/i.test(partes.v1 || "")) return false;
  const ms = Number(partes.ts) < 100000000000 ? Number(partes.ts) * 1000 : Number(partes.ts);
  if (Math.abs(agora - ms) > 24 * 60 * 60 * 1000) return false;
  const manifest = "id:" + id.toLowerCase() + ";request-id:" + requestId + ";ts:" + partes.ts + ";";
  const esperado = createHmac("sha256", secret).update(manifest).digest();
  const recebido = Buffer.from(partes.v1, "hex");
  return recebido.length === esperado.length && timingSafeEqual(esperado, recebido);
}
