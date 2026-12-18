-- Chave prevista. Ativação somente após confirmação do cadastro na CAIXA.
create table if not exists public.ipecc_pix_caixa (
  id text primary key check (id = 'caixa'),
  chave text not null check (chave = '05965225000104'),
  ativo boolean not null default false,
  confirmado_em timestamptz,
  confirmado_por uuid,
  updated_at timestamptz not null default now(),
  check (not ativo or (confirmado_em is not null and confirmado_por is not null))
);
alter table public.ipecc_pix_caixa enable row level security;
revoke all on public.ipecc_pix_caixa from anon, authenticated;
grant all on public.ipecc_pix_caixa to service_role;
insert into public.ipecc_pix_caixa (id,chave,ativo)
values ('caixa','05965225000104',false) on conflict (id) do nothing;
