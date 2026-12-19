import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { CNPJ_IPECC_PIX, gerarPixCaixa, crc16Pix } from "../lib/doacoes/pixCaixa.ts";
import { PIX_CAIXA_QR_PNG, PIX_CAIXA_QR_SHA256 } from "../lib/doacoes/pixCaixaQr.ts";

test("BR Code contém a chave institucional e CRC válido", () => {
  const codigo = gerarPixCaixa();
  assert.equal(CNPJ_IPECC_PIX, "05965225000104");
  assert.ok(codigo.includes("0114" + CNPJ_IPECC_PIX));
  assert.equal(codigo.slice(-8, -4), "6304");
  assert.equal(codigo.slice(-4), crc16Pix(codigo.slice(0, -4)));
});

test("QR incorporado corresponde à versão atual do BR Code", () => {
  assert.equal(createHash("sha256").update(gerarPixCaixa()).digest("hex"), PIX_CAIXA_QR_SHA256);
  assert.ok(PIX_CAIXA_QR_PNG.startsWith("data:image/png;base64,"));
  const png = Buffer.from(PIX_CAIXA_QR_PNG.split(",")[1], "base64");
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16), png.readUInt32BE(20));
});
