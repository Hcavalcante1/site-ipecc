-- Aplicar antes de habilitar o módulo em produção.
create table if not exists public.ipecc_campanhas_doacao (
  id text primary key check (id ~ '^[a-z0-9-]{1,80}$'),
  titulo text not null check (char_length(titulo) between 1 and 120),
  descricao text not null check (char_length(descricao) <= 1200),
  imagem text not null,
  meta_centavos bigint check (meta_centavos > 0),
  unidade text check (char_length(unidade) <= 100),
  custo_unidade_centavos bigint check (custo_unidade_centavos > 0),
  publicada boolean not null default false,
  ordem integer not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.ipecc_doacao_intencoes (
  id uuid primary key default gen_random_uuid(),
  campanha_id text not null references public.ipecc_campanhas_doacao(id),
  valor_centavos bigint not null check (valor_centavos between 1000 and 10000000),
  frequencia text not null check (frequencia in ('unica','mensal')),
  email text not null,
  provedor_id text unique,
  status text not null default 'iniciada',
  created_at timestamptz not null default now()
);
create table if not exists public.ipecc_doacao_pagamentos (
  id text primary key,
  intencao_id uuid not null references public.ipecc_doacao_intencoes(id),
  valor_centavos bigint not null check (valor_centavos >= 0),
  status text not null,
  aprovado_em timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists ipecc_doacao_pagamentos_intencao on public.ipecc_doacao_pagamentos(intencao_id);
create table if not exists public.ipecc_doacao_contatos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('empresa','materiais')),
  nome text not null,
  email text not null,
  mensagem text not null,
  atendido boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.ipecc_doacao_limites (
  chave text primary key,
  janela bigint not null,
  tentativas integer not null
);
alter table public.ipecc_campanhas_doacao enable row level security;
alter table public.ipecc_doacao_intencoes enable row level security;
alter table public.ipecc_doacao_pagamentos enable row level security;
alter table public.ipecc_doacao_contatos enable row level security;
alter table public.ipecc_doacao_limites enable row level security;
revoke all on public.ipecc_campanhas_doacao, public.ipecc_doacao_intencoes,
  public.ipecc_doacao_pagamentos, public.ipecc_doacao_contatos,
  public.ipecc_doacao_limites from anon, authenticated;
grant all on public.ipecc_campanhas_doacao, public.ipecc_doacao_intencoes,
  public.ipecc_doacao_pagamentos, public.ipecc_doacao_contatos,
  public.ipecc_doacao_limites to service_role;

create or replace function public.ipecc_doacao_limitar(p_chave text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer; w bigint;
begin
  if length(p_chave) <> 64 then return false; end if;
  w := floor(extract(epoch from now()) / 600);
  insert into public.ipecc_doacao_limites as l (chave, janela, tentativas)
    values (p_chave, w, 1)
    on conflict (chave) do update set
      janela = excluded.janela,
      tentativas = case when l.janela = excluded.janela then l.tentativas + 1 else 1 end
    returning tentativas into n;
  delete from public.ipecc_doacao_limites where janela < w - 144;
  return n <= 15;
end;
$$;
revoke all on function public.ipecc_doacao_limitar(text) from public, anon, authenticated;
grant execute on function public.ipecc_doacao_limitar(text) to service_role;

insert into public.ipecc_campanhas_doacao (id,titulo,descricao,imagem,publicada,ordem) values
 ('esporte','Esporte e inclusão','Amplie o acesso a atividades esportivas e à convivência comunitária.','/media/projetos/eixos/eixo-esporte.jpg',true,1),
 ('cultura','Cultura e arte','Apoie experiências culturais, oficinas e o acesso à arte.','/media/projetos/eixos/eixo-cultura.jpg',true,2),
 ('educacao','Educação e formação','Contribua para oportunidades de aprendizagem e qualificação.','/media/projetos/eixos/eixo-educacao.jpg',true,3),
 ('cidadania','Cidadania','Fortaleça ações de participação e desenvolvimento comunitário.','/media/home/destaques/acao-social.jpg',true,4),
 ('institucional','Apoio institucional','Ajude a manter a estrutura e as atividades do IPECC.','/media/home/impacto/impacto-social.jpg',true,5)
on conflict (id) do nothing;

create or replace function public.ipecc_doacao_totais()
returns table(campanha_id text, total_centavos bigint)
language sql stable security invoker set search_path = '' as $$
  select i.campanha_id, coalesce(sum(p.valor_centavos) filter (where p.status = 'approved'), 0)::bigint
  from public.ipecc_doacao_intencoes i
  join public.ipecc_doacao_pagamentos p on p.intencao_id = i.id
  group by i.campanha_id
$$;
revoke all on function public.ipecc_doacao_totais() from public, anon, authenticated;
grant execute on function public.ipecc_doacao_totais() to service_role;
