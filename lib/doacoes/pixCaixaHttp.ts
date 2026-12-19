type PixPublico = { chave: string; copiaCola: string; qr: string | null };

// A configuração interna e os motivos detalhados ficam restritos ao admin.
export function respostaPixPublico(resultado: { pix: PixPublico | null; motivo: string }): Response {
  const indisponivel = resultado.motivo === "consulta_indisponivel" || resultado.motivo === "configuracao_servidor";
  return Response.json({ pix: resultado.pix }, {
    status: indisponivel ? 503 : 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "CDN-Cache-Control": "no-store",
      "Vercel-CDN-Cache-Control": "no-store",
    },
  });
}
