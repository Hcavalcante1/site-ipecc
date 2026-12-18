import test from "node:test";
import assert from "node:assert/strict";
import { CNPJ_IPECC_PIX, crc16Pix, gerarPixCaixa } from "../lib/doacoes/pixCaixa.ts";

test("CRC16 CCITT e chave institucional", () => {
  assert.equal(crc16Pix("123456789"), "29B1");
  assert.equal(CNPJ_IPECC_PIX, "05965225000104");
});
test("BR Code estático contém a chave e CRC válido", () => {
  const p = gerarPixCaixa();
  assert.ok(p.includes("0014br.gov.bcb.pix"));
  assert.ok(p.includes("0114" + CNPJ_IPECC_PIX));
  assert.ok(p.includes("5303986"));
  assert.equal(p.slice(-8, -4), "6304");
  assert.equal(p.slice(-4), crc16Pix(p.slice(0, -4)));
});
