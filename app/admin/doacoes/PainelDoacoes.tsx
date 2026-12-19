"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { IMAGENS_DOACOES, moeda, type Campanha } from "@/lib/doacoes/modelo";
import styles from "./painel.module.css";

type Pagamento = { id: string; valor_centavos: number; status: string; aprovado_em: string | null; ipecc_doacao_intencoes: { campanha_id: string; frequencia: string; email: string } | null };
type Contato = { id: string; tipo: string; nome: string; email: string; mensagem: string; atendido: boolean; created_at: string };
type Recorrencia = { id: string; campanha_id: string; status: string; created_at: string };
type Dados = { diagnosticoPix?: string; campanhas: Campanha[]; totais: { campanha_id: string; total_centavos: number }[]; pagamentos: Pagamento[]; contatos: Contato[]; recorrencias: Recorrencia[]; habilitadas: boolean; pix: { chave: string; ativo: boolean; confirmado_em: string | null } };

const mensagensPix: Record<string, string> = {
  disponivel: "Consulta pública pronta, com QR Code e Copia e Cola.",
  sem_qr: "Copia e Cola disponível. O QR precisa ser atualizado.",
  sem_registro: "Cadastro Pix não encontrado neste ambiente.",
  desativado: "Pix desativado na configuração.",
  sem_confirmacao: "Confirmação do cadastro pendente.",
  chave_divergente: "A chave cadastrada diverge do CNPJ institucional.",
  consulta_indisponivel: "Falha na consulta ao banco. Verifique a conexão do servidor.",
  configuracao_servidor: "Configuração de acesso ao Supabase ausente no servidor.",
};

const nova = (): Campanha => ({
  id: "", titulo: "", descricao: "", imagem: IMAGENS_DOACOES[0], meta_centavos: null,
  unidade: null, custo_unidade_centavos: null, publicada: false, ordem: 0, arrecadado_centavos: 0,
});
const dataBR = (s: string | null) => s ? new Date(s).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—";
const cents = (s: string) => s.trim() === "" ? null : Math.round(Number(s.replace(",", ".")) * 100);
const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[\s]*[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};

export default function PainelDoacoes() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [aba, setAba] = useState<"campanhas" | "pagamentos" | "recorrencias" | "contatos">("campanhas");
  const [edit, setEdit] = useState<Campanha | null>(null);
  const [novaCampanha, setNovaCampanha] = useState(false);
  const [meta, setMeta] = useState("");
  const [custo, setCusto] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pixConfirmado, setPixConfirmado] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/doacoes", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Acesso indisponível.");
      setDados(j);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Falha ao carregar."); }
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  async function salvar(payload: object) {
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/admin/doacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Falha ao salvar.");
      setMsg("Alterações salvas.");
      await carregar();
      setEdit(null);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Falha ao salvar."); }
    finally { setBusy(false); }
  }

  function editar(c: Campanha, isNew: boolean) {
    setEdit({ ...c }); setNovaCampanha(isNew);
    setMeta(c.meta_centavos == null ? "" : String(c.meta_centavos / 100));
    setCusto(c.custo_unidade_centavos == null ? "" : String(c.custo_unidade_centavos / 100));
    setMsg("");
  }

  function enviarCampanha(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    const id = novaCampanha ? edit.id.trim() : edit.id;
    if (!/^[a-z0-9-]{1,80}$/.test(id)) { setMsg("Use um identificador com letras minúsculas, números ou hífen."); return; }
    if (novaCampanha && dados?.campanhas.some((c) => c.id === id)) { setMsg("Esse identificador já existe."); return; }
    const m = cents(meta), u = cents(custo);
    if ((m !== null && (!Number.isSafeInteger(m) || m <= 0)) ||
      (u !== null && (!Number.isSafeInteger(u) || u <= 0)) || (!!edit.unidade?.trim() !== (u !== null))) {
      setMsg("Confira a meta e o par unidade e custo."); return;
    }
    void salvar({ ...edit, id, acao: "campanha", meta_centavos: m, custo_unidade_centavos: u, unidade: edit.unidade?.trim() || null });
  }

  function exportar() {
    if (!dados) return;
    const rows = [["Pagamento", "Causa", "Frequência", "Valor em centavos", "Status", "Data"],
      ...dados.pagamentos.map((p) => [p.id, p.ipecc_doacao_intencoes?.campanha_id, p.ipecc_doacao_intencoes?.frequencia, p.valor_centavos, p.status, dataBR(p.aprovado_em)])];
    const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "doacoes-recentes-ipecc.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const total = dados?.totais.reduce((s, t) => s + Number(t.total_centavos), 0) || 0;
  return <main className={styles.panel}>
    <Link href="/admin/paginas">← Páginas do site</Link>
    <header><div><p>IPECC · Gestão institucional</p><h1>Doações</h1></div>
      <Link href="/doe" target="_blank" rel="noreferrer">Abrir página pública ↗</Link></header>
    {msg && <p role="status" className={styles.notice}>{msg}</p>}
    {!dados ? <button onClick={() => void carregar()}>Carregar dados</button> : <>
      <div className={styles.stats}>
        <div><small>Arrecadação confirmada</small><strong>{moeda(total)}</strong></div>
        <div><small>Campanhas publicadas</small><strong>{dados.campanhas.filter((c) => c.publicada).length}</strong></div>
        <div><small>Recebimentos online</small><strong>{dados.habilitadas ? "Habilitados" : "Em configuração"}</strong></div>
      </div>
      <section className={styles.form} aria-label="Pix CAIXA">
        <h2>Pix CAIXA</h2>
        <p>Chave CNPJ 05.965.225/0001-04 · {dados.pix.ativo ? "Ativo na configuração" : "Aguardando ativação"}</p>
        <p role="status">Diagnóstico da página pública · {mensagensPix[dados.diagnosticoPix || ""] || "Indisponível nesta versão."}</p>
        <small>Cadastre a chave na CAIXA e confira se ela aponta para a conta do IPECC antes de ativar. O recebimento é conferido pelo extrato.</small>
        {dados.pix.ativo ? <button disabled={busy} onClick={() => { setPixConfirmado(false); void salvar({ acao: "pix_caixa", ativo: false }); }}>Desativar Pix</button> : <>
          <label className={styles.check}><input type="checkbox" checked={pixConfirmado} onChange={(e) => setPixConfirmado(e.target.checked)} /> Confirmo que a chave foi cadastrada na CAIXA e pertence ao IPECC.</label>
          <button disabled={busy || !pixConfirmado} onClick={() => { void salvar({ acao: "pix_caixa", ativo: true, confirmado: pixConfirmado }); }}>Ativar Pix na página pública</button>
        </>}
      </section>
      <nav className={styles.tabs} aria-label="Seções de doações">
        {([["campanhas","Campanhas"],["pagamentos","Pagamentos"],["recorrencias","Mensalidades"],["contatos","Contatos"]] as const).map(([id, label]) =>
          <button key={id} aria-pressed={aba === id} onClick={() => { setAba(id); setEdit(null); setMsg(""); }}>{label}</button>)}
      </nav>
      {aba === "campanhas" && <>
        <button onClick={() => editar(nova(), true)}>+ Nova campanha</button>
        {edit && <form className={styles.form} onSubmit={enviarCampanha}>
          <h2>{novaCampanha ? "Nova campanha" : "Editar campanha"}</h2>
          <label>Identificador<input value={edit.id} disabled={!novaCampanha} required maxLength={80} onChange={(e) => setEdit({ ...edit, id: e.target.value })} /></label>
          <label>Título<input value={edit.titulo} required maxLength={120} onChange={(e) => setEdit({ ...edit, titulo: e.target.value })} /></label>
          <label>Descrição<textarea value={edit.descricao} maxLength={1200} onChange={(e) => setEdit({ ...edit, descricao: e.target.value })} /></label>
          <label>Imagem institucional<select value={edit.imagem} onChange={(e) => setEdit({ ...edit, imagem: e.target.value })}>
            {IMAGENS_DOACOES.map((p, i) => <option key={p} value={p}>Foto institucional {i + 1}</option>)}
          </select></label>
          <div className={styles.previews}>{IMAGENS_DOACOES.map((p, i) => <button key={p} type="button" aria-pressed={edit.imagem === p}
            onClick={() => setEdit({ ...edit, imagem: p })} aria-label={"Selecionar foto " + (i + 1)}>
            <span style={{ backgroundImage: "url('" + p + "')" }} />
          </button>)}</div>
          <label>Meta em reais (opcional)<input type="number" min="0.01" step="0.01" value={meta} onChange={(e) => setMeta(e.target.value)} /></label>
          <label>Unidade de impacto (opcional)<input maxLength={100} placeholder="Ex.: kits esportivos" value={edit.unidade || ""} onChange={(e) => setEdit({ ...edit, unidade: e.target.value })} /></label>
          <label>Custo comprovado por unidade em reais<input type="number" min="0.01" step="0.01" value={custo} onChange={(e) => setCusto(e.target.value)} /></label>
          <label>Ordem<input type="number" min="0" max="9999" value={edit.ordem} onChange={(e) => setEdit({ ...edit, ordem: Number(e.target.value) })} /></label>
          <label className={styles.check}><input type="checkbox" checked={edit.publicada} onChange={(e) => setEdit({ ...edit, publicada: e.target.checked })} /> Publicada</label>
          <div><button type="submit" disabled={busy}>Salvar campanha</button> <button type="button" onClick={() => setEdit(null)}>Cancelar</button></div>
        </form>}
        <div className={styles.list}>{dados.campanhas.map((c) => <article key={c.id}>
          <h3>{c.titulo}</h3><p>{c.publicada ? "Publicada" : "Rascunho"}</p>
          <button onClick={() => editar(c, false)}>Editar</button>
        </article>)}</div>
      </>}
      {aba === "pagamentos" && <>
        <p>Até 100 pagamentos recentes.</p><button onClick={exportar}>Exportar CSV</button>
        <div className={styles.list}>{dados.pagamentos.map((p) => <article key={p.id}>
          <h3>{moeda(Number(p.valor_centavos))} · {p.status}</h3>
          <p>{p.ipecc_doacao_intencoes?.campanha_id} · {p.ipecc_doacao_intencoes?.email} · {dataBR(p.aprovado_em)}</p>
          {p.status === "approved" && Number(p.valor_centavos) > 0 && <a href={"/api/admin/doacoes/recibo?id=" + encodeURIComponent(p.id)} target="_blank" rel="noreferrer">Comprovante para impressão ↗</a>}
        </article>)}</div>
      </>}
      {aba === "recorrencias" && <>
        <p>Até 100 contribuições mensais recentes.</p>
        <div className={styles.list}>{dados.recorrencias.map((r) => <article key={r.id}>
          <h3>{r.campanha_id}</h3><p>{r.status} · {dataBR(r.created_at)}</p>
        </article>)}</div>
      </>}
      {aba === "contatos" && <div className={styles.list}>{dados.contatos.map((c) => <article key={c.id}>
        <h3>{c.nome} · {c.tipo}</h3><p>{c.email} · {dataBR(c.created_at)}</p><p>{c.mensagem}</p>
        <button disabled={busy} onClick={() => void salvar({ acao: "contato", id: c.id, atendido: !c.atendido })}>{c.atendido ? "Reabrir" : "Marcar atendido"}</button>
      </article>)}</div>}
    </>}
  </main>;
}
