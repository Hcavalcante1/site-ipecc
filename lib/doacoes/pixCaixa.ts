export const CNPJ_IPECC_PIX = "05965225000104";

function campo(id: string, valor: string) {
  if (valor.length > 99 || !/^[\x20-\x7E]*$/.test(valor)) throw new Error("Campo Pix inválido");
  return id + String(valor.length).padStart(2, "0") + valor;
}

export function crc16Pix(texto: string) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// BR Code estático sem valor fixo. O pagador informa o valor no aplicativo bancário.
export function gerarPixCaixa() {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", CNPJ_IPECC_PIX);
  const payload = campo("00", "01") + campo("26", conta) + campo("52", "0000") +
    campo("53", "986") + campo("58", "BR") + campo("59", "IPECC") +
    campo("60", "SUZANO") + campo("62", campo("05", "***")) + "6304";
  return payload + crc16Pix(payload);
}
