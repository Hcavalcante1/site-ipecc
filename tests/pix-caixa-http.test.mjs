import test from "node:test";
import assert from "node:assert/strict";
import { respostaPixPublico } from "../lib/doacoes/pixCaixaHttp.ts";

test("Pix disponível é servido sem cache", async () => {
  const pix = { chave: "05965225000104", copiaCola: "codigo", qr: "data:image/png;base64,AA==" };
  const resposta = respostaPixPublico({ pix, motivo: "disponivel" });
  assert.equal(resposta.status, 200);
  assert.match(resposta.headers.get("cache-control"), /no-store/);
  assert.equal(resposta.headers.get("vercel-cdn-cache-control"), "no-store");
  assert.deepEqual(await resposta.json(), { pix });
});

test("Pix desativado não é exposto", async () => {
  const resposta = respostaPixPublico({ pix: null, motivo: "desativado" });
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), { pix: null });
});

test("falha de consulta retorna indisponibilidade sem detalhes internos", async () => {
  const resposta = respostaPixPublico({ pix: null, motivo: "configuracao_servidor" });
  assert.equal(resposta.status, 503);
  assert.deepEqual(await resposta.json(), { pix: null });
});
