import test from "node:test";
import assert from "node:assert/strict";
import { dataHojeSaoPaulo, statusConvenioExibido } from "../lib/transparencia/statusConvenio.ts";

test("encerra após o último dia de vigência", () => {
  const item = { status: "Vigente", vigencia_fim: "2026-11-30" };
  assert.equal(statusConvenioExibido(item, "2026-11-30"), "Vigente");
  assert.equal(statusConvenioExibido(item, "2026-12-01"), "Encerrado");
  assert.equal(statusConvenioExibido({ ...item, vigencia_fim: "2027-01-31" }, "2026-12-01"), "Vigente");
});
test("preserva situações especiais e ausência de data", () => {
  for (const status of ["Suspenso", "Em análise", "Finalizado", "Encerrado"]) {
    assert.equal(statusConvenioExibido({ status, vigencia_fim: "2026-11-30" }, "2026-12-18"), status);
  }
  assert.equal(statusConvenioExibido({ status: "Vigente" }, "2026-12-18"), "Vigente");
  assert.equal(statusConvenioExibido({ status: "Em execução", vigencia_fim: "2026-11-30" }, "2026-12-18"), "Encerrado");
});
test("usa a data de São Paulo", () => {
  assert.equal(dataHojeSaoPaulo(new Date("2026-12-01T01:00:00Z")), "2026-11-30");
});
