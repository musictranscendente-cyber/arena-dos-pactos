-- Cosmic Citadel: vendas de Gemas (Google Play). Cole no Supabase em: SQL Editor > New query > Run.
-- O jogo só ANOTA (inserir); ninguém lê pelo jogo. Você vê tudo no Table Editor (tabela "compras" e a view "painel_vendas").
-- token = código da compra na Google Play (único: a mesma compra nunca é anotada duas vezes).

create table if not exists public.compras (
  token text primary key check (char_length(token) <= 400),
  criado timestamptz not null default now(),
  produto text not null check (char_length(produto) <= 40),
  gemas int not null check (gemas between 1 and 100000),
  pedido text check (char_length(pedido) <= 80),
  conta uuid
);
create index if not exists compras_criado on public.compras (criado);

alter table public.compras enable row level security;
drop policy if exists "jogo anota compras" on public.compras;
create policy "jogo anota compras" on public.compras for insert to anon, authenticated with check (true);

-- Vendas por dia (quantas compras e quantas Gemas por pacote)
create or replace view public.painel_vendas with (security_invoker = true) as
select (criado at time zone 'America/Sao_Paulo')::date as dia, produto, count(*) as compras, sum(gemas) as gemas
from public.compras group by 1, 2 order by 1 desc, 2;
