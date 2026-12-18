"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { moeda, validarContribuicao, type Campanha } from "@/lib/doacoes/modelo";
import styles from "./doe.module.css";

const VALORES = [3000, 5000, 10000, 20000];

export default function DoacoesExperiencia({ campanhas, habilitadas }: { campanhas: Campanha[]; habilitadas: boolean }) {
  const [causa, setCausa] = useState(campanhas[0]?.id || "");
  const [frequencia, setFrequencia] = useState<"unica" | "mensal">("unica");
  const [valor, setValor] = useState(5000);
  const [outro, setOutro] = useState(false);
  const [valorLivre, setValorLivre] = useState("");
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [tipoContato, setTipoContato] = useState<"empresa" | "materiais">("empresa");
  const [contatoEstado, setContatoEstado] = useState<"idle" | "sending" | "sent">("idle");
  const [contatoErro, setContatoErro] = useState("");
  const selecionada = campanhas.find((c) => c.id === causa);
  const quantidade = selecionada?.custo_unidade_centavos && selecionada.unidade
    ? Math.floor(valor / selecionada.custo_unidade_centavos) : 0;

  function escolher(id: string, ir = false) {
    setCausa(id);
    setErro("");
    if (ir) document.getElementById("contribuir")?.scrollIntoView({ behavior: "smooth" });
  }

  async function doar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    if (!selecionada || !validarContribuicao(valor, frequencia)) {
      setErro("Escolha uma causa e um valor entre R$ 10 e R$ 100.000.");
      return;
    }
    setEnviando(true);
    try {
      const r = await fetch("/api/doacoes/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campanha_id: causa, frequencia, valor_centavos: valor, email }),
      });
      const data = await r.json();
      if (!r.ok || !data.url) throw new Error(data.error || "Não foi possível iniciar.");
      window.location.assign(data.url);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível iniciar.");
      setEnviando(false);
    }
  }

  async function enviarContato(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setContatoErro("");
    setContatoEstado("sending");
    try {
      const r = await fetch("/api/doacoes/contato", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo: tipoContato, nome: form.get("nome"), email: form.get("email"),
          mensagem: form.get("mensagem"), consentimento: form.get("consentimento") === "on" }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Falha no envio.");
      setContatoEstado("sent");
    } catch (e) {
      setContatoErro(e instanceof Error ? e.message : "Falha no envio.");
      setContatoEstado("idle");
    }
  }

  return <>
    <section id="causas" className={styles.section}>
      <div className={styles.sectionIntro}>
        <div><p className={styles.kicker}>01 · Escolha sua causa</p><h2>Onde seu apoio pode chegar</h2></div>
        <p>Conheça as áreas de atuação e escolha aquela que deseja fortalecer.</p>
      </div>
      {campanhas.length ? <div className={styles.cards}>
        {campanhas.map((c) => <article key={c.id} className={causa === c.id ? styles.causeSelected : styles.causeCard}>
          <div className={styles.cardImage} style={{ backgroundImage: "url('" + c.imagem + "')" }} />
          <div className={styles.cardBody}>
            <h3>{c.titulo}</h3><p>{c.descricao}</p>
            {c.meta_centavos && <div className={styles.progressBox}>
              <div className={styles.progress} role="progressbar" aria-label={"Meta de " + c.titulo}
                aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(c.arrecadado_centavos / c.meta_centavos * 100))}>
                <span style={{ width: Math.min(100, c.arrecadado_centavos / c.meta_centavos * 100) + "%" }} />
              </div>
              <small>{moeda(c.arrecadado_centavos)} de {moeda(c.meta_centavos)}</small>
            </div>}
            <button type="button" className={styles.cardButton} onClick={() => escolher(c.id, true)}>
              Apoiar esta causa <span aria-hidden>→</span>
            </button>
          </div>
        </article>)}
      </div> : <p>Nenhuma campanha disponível no momento.</p>}
    </section>

    <section id="contribuir" className={styles.donationBand}>
      <div className={styles.donationInner}>
        <div className={styles.donationIntro}>
          <p className={styles.kicker}>02 · Sua contribuição</p>
          <h2>Faça sua doação</h2>
          <p>Escolha a frequência e o valor. A finalização acontece no ambiente seguro do provedor de pagamento.</p>
          {selecionada && <div className={styles.causePreview}>
            <div style={{ backgroundImage: "url('" + selecionada.imagem + "')" }} />
            <p><small>Causa selecionada</small><strong>{selecionada.titulo}</strong></p>
          </div>}
          <div className={styles.trust}><span aria-hidden>✓</span> Consulte nossos documentos e parcerias na <Link href="/transparencia">Transparência</Link>.</div>
        </div>
        <form className={styles.formCard} onSubmit={doar}>
          <fieldset><legend>Frequência</legend>
            <div className={styles.options}>
              {(["unica", "mensal"] as const).map((v) => <button key={v} type="button" aria-pressed={frequencia === v}
                className={frequencia === v ? styles.selected : styles.option} onClick={() => setFrequencia(v)}>
                {v === "unica" ? "Uma vez" : "Mensal"}
              </button>)}
            </div>
          </fieldset>
          <label className={styles.field}>Causa
            <select value={causa} onChange={(e) => escolher(e.target.value)} required>
              {!campanhas.length && <option value="">Sem causas disponíveis</option>}
              {campanhas.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}
            </select>
          </label>
          <fieldset><legend>Valor da contribuição</legend>
            <div className={styles.amounts}>
              {VALORES.map((v) => <button key={v} type="button" aria-pressed={!outro && valor === v}
                className={!outro && valor === v ? styles.selected : styles.option}
                onClick={() => { setOutro(false); setValor(v); }}>{moeda(v)}</button>)}
              <button type="button" aria-pressed={outro} className={outro ? styles.selected : styles.option}
                onClick={() => { setOutro(true); setValor(0); }}>Outro valor</button>
            </div>
          </fieldset>
          {outro && <label className={styles.field}>Valor em reais
            <input type="number" inputMode="decimal" min="10" max="100000" step="0.01" required value={valorLivre}
              onChange={(e) => { setValorLivre(e.target.value); setValor(Math.round(Number(e.target.value) * 100)); }} />
          </label>}
          {quantidade > 0 && <p className={styles.impact}>Estimativa de apoio equivalente a {quantidade} {selecionada?.unidade}. O valor de referência foi cadastrado pelo Instituto.</p>}
          <label className={styles.field}>Seu e-mail
            <input type="email" autoComplete="email" maxLength={254} required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <div className={styles.summary}><span>Total {frequencia === "mensal" ? "por mês" : "único"}</span><strong>{moeda(valor || 0)}</strong></div>
          {frequencia === "mensal" && <small>A cobrança será recorrente após sua autorização no provedor.</small>}
          <button type="submit" className={styles.primary} disabled={!habilitadas || enviando || !selecionada}>
            {enviando ? "Abrindo pagamento…" : "Continuar para pagamento"} <span aria-hidden>→</span>
          </button>
          {!habilitadas && <p className={styles.note}>Recebimentos online em configuração. Para apoiar agora, <Link href="/contato">entre em contato com o IPECC</Link>.</p>}
          {erro && <p className={styles.error} role="alert">{erro}</p>}
          <small>Leia a <Link href="/politica-privacidade">Política de Privacidade</Link> para conhecer o tratamento dos seus dados.</small>
        </form>
      </div>
    </section>

    <section id="parcerias" className={styles.section}>
      <div className={styles.sectionIntro}>
        <div><p className={styles.kicker}>03 · Outras formas de apoiar</p><h2>Vamos construir juntos</h2></div>
        <p>Empresas e pessoas também podem contribuir com materiais e parcerias.</p>
      </div>
      <div className={styles.contactGrid}>
        <div className={styles.contactInfo}>
          <div className={styles.options}>
            <button type="button" className={tipoContato === "empresa" ? styles.selected : styles.option} aria-pressed={tipoContato === "empresa"} onClick={() => { setTipoContato("empresa"); setContatoEstado("idle"); }}>Empresa parceira</button>
            <button type="button" className={tipoContato === "materiais" ? styles.selected : styles.option} aria-pressed={tipoContato === "materiais"} onClick={() => { setTipoContato("materiais"); setContatoEstado("idle"); }}>Doar materiais</button>
          </div>
          <h3>{tipoContato === "empresa" ? "Parcerias institucionais" : "Doação de materiais"}</h3>
          <p>{tipoContato === "empresa" ? "Apresente uma proposta de apoio ou patrocínio para avaliação da equipe." : "Informe os itens disponíveis para avaliarmos a necessidade e a logística."}</p>
        </div>
        {contatoEstado === "sent" ? <div className={styles.formCard} role="status">
          <h3>Mensagem recebida</h3><p>A equipe do IPECC poderá responder pelo e-mail informado.</p>
          <button type="button" className={styles.option} onClick={() => setContatoEstado("idle")}>Enviar outra mensagem</button>
        </div> : <form className={styles.formCard} onSubmit={enviarContato}>
          <label className={styles.field}>Nome ou responsável<input name="nome" autoComplete="name" required minLength={2} maxLength={120} /></label>
          <label className={styles.field}>E-mail<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          <label className={styles.field}>Sua proposta<textarea name="mensagem" required minLength={10} maxLength={1500} rows={4} /></label>
          <label className={styles.consent}><input name="consentimento" type="checkbox" required /> Autorizo o IPECC a usar estes dados para responder ao contato.</label>
          <button type="submit" className={styles.primary} disabled={contatoEstado === "sending"}>{contatoEstado === "sending" ? "Enviando…" : "Enviar proposta"}</button>
          {contatoErro && <p className={styles.error} role="alert">{contatoErro}</p>}
        </form>}
      </div>
    </section>
    <section className={styles.faq}>
      <div className={styles.section}>
        <p className={styles.kicker}>Informações</p><h2>Perguntas frequentes</h2>
        <details><summary>Como acompanho a aplicação dos recursos?</summary><p>Consulte a página de <Link href="/transparencia">Transparência do IPECC</Link> e entre em contato para informações sobre uma campanha.</p></details>
        <details><summary>Posso cancelar uma contribuição mensal?</summary><p>Sim. A gestão da cobrança recorrente é feita pelo provedor. Use os canais de atendimento do provedor ou <Link href="/contato">fale com o IPECC</Link>.</p></details>
        <details><summary>Quais meios de pagamento estão disponíveis?</summary><p>As opções disponíveis aparecem no ambiente do provedor ao finalizar a contribuição.</p></details>
      </div>
    </section>
  </>;
}
