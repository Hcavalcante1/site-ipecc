import test from "node:test";
import assert from "node:assert/strict";
import { validarContribuicao, moeda, CAMPANHAS_INICIAIS } from "../lib/doacoes/modelo.ts";

test("aceita valores em centavos e frequências válidas", () => {
  assert.equal(validarContribuicao(1000, "unica"), true);
  assert.equal(validarContribuicao(5000, "mensal"), true);
  for (const valor of [0, -1, 999, 10000001, 10.5, "5000", NaN, Infinity]) {
    assert.equal(validarContribuicao(valor, "unica"), false);
  }
  assert.equal(validarContribuicao(5000, "anual"), false);
});
test("campanhas iniciais têm identificadores únicos e não inventam metas", () => {
  assert.equal(new Set(CAMPANHAS_INICIAIS.map((c) => c.id)).size, CAMPANHAS_INICIAIS.length);
  assert.ok(CAMPANHAS_INICIAIS.every((c) => c.meta_centavos === null && c.arrecadado_centavos === 0));
});
test("formata centavos em reais", () => {
  assert.match(moeda(12345), /123,45/);
});
