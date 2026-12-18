type ConvenioComVigencia = {
  status?: string | null;
  vigencia_fim?: string | null;
};

export function dataHojeSaoPaulo(agora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(agora);
  const parte = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((item) => item.type === tipo)?.value ?? "";
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

export function statusConvenioExibido(
  convenio: ConvenioComVigencia,
  hoje: string = dataHojeSaoPaulo()
): string | null | undefined {
  const status = convenio.status?.trim().toLocaleLowerCase("pt-BR");
  const fim = convenio.vigencia_fim?.slice(0, 10);
  if (
    (status === "vigente" || status === "em execução" || status === "em execucao") &&
    fim && /^\d{4}-\d{2}-\d{2}$/.test(fim) && fim < hoje
  ) {
    return "Encerrado";
  }
  return convenio.status;
}
