export type Campanha = {
  id: string;
  titulo: string;
  descricao: string;
  imagem: string;
  meta_centavos: number | null;
  unidade: string | null;
  custo_unidade_centavos: number | null;
  publicada: boolean;
  ordem: number;
  arrecadado_centavos: number;
};

export const IMAGENS_DOACOES = [
  "/media/projetos/eixos/eixo-esporte.jpg",
  "/media/projetos/eixos/eixo-cultura.jpg",
  "/media/projetos/eixos/eixo-educacao.jpg",
  "/media/home/destaques/acao-social.jpg",
  "/media/home/impacto/impacto-social.jpg",
] as const;

export const CAMPANHAS_INICIAIS: Campanha[] = [
  { id: "esporte", titulo: "Esporte e inclusão", descricao: "Amplie o acesso a atividades esportivas e à convivência comunitária.", imagem: IMAGENS_DOACOES[0], meta_centavos: null, unidade: null, custo_unidade_centavos: null, publicada: true, ordem: 1, arrecadado_centavos: 0 },
  { id: "cultura", titulo: "Cultura e arte", descricao: "Apoie experiências culturais, oficinas e o acesso à arte.", imagem: IMAGENS_DOACOES[1], meta_centavos: null, unidade: null, custo_unidade_centavos: null, publicada: true, ordem: 2, arrecadado_centavos: 0 },
  { id: "educacao", titulo: "Educação e formação", descricao: "Contribua para oportunidades de aprendizagem e qualificação.", imagem: IMAGENS_DOACOES[2], meta_centavos: null, unidade: null, custo_unidade_centavos: null, publicada: true, ordem: 3, arrecadado_centavos: 0 },
  { id: "cidadania", titulo: "Cidadania", descricao: "Fortaleça ações de participação e desenvolvimento comunitário.", imagem: IMAGENS_DOACOES[3], meta_centavos: null, unidade: null, custo_unidade_centavos: null, publicada: true, ordem: 4, arrecadado_centavos: 0 },
  { id: "institucional", titulo: "Apoio institucional", descricao: "Ajude a manter a estrutura e as atividades do IPECC.", imagem: IMAGENS_DOACOES[4], meta_centavos: null, unidade: null, custo_unidade_centavos: null, publicada: true, ordem: 5, arrecadado_centavos: 0 },
];

export function moeda(centavos: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);
}

export function validarContribuicao(valor: unknown, frequencia: unknown) {
  return typeof valor === "number" && Number.isSafeInteger(valor) &&
    valor >= 1000 && valor <= 10000000 &&
    (frequencia === "unica" || frequencia === "mensal");
}
