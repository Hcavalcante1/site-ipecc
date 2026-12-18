import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verificarAssinatura } from "../lib/doacoes/assinatura.ts";

test("valida assinatura do provedor e rejeita alterações", () => {
  const agora = 1797620000000, ts = String(agora), secret = "segredo-de-teste";
  const mac = createHmac("sha256", secret).update("id:123;request-id:abc;ts:" + ts + ";").digest("hex");
  const sig = "ts=" + ts + ",v1=" + mac;
  assert.equal(verificarAssinatura("123", "abc", sig, secret, agora), true);
  assert.equal(verificarAssinatura("124", "abc", sig, secret, agora), false);
  assert.equal(verificarAssinatura("123", "abc", sig, "outro", agora), false);
  assert.equal(verificarAssinatura("123", "abc", sig, secret, agora + 90000000), false);
  assert.equal(verificarAssinatura("123", null, sig, secret, agora), false);
});
