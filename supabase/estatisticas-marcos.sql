-- Cosmic Citadel: marcos do caminho do jogador (para ver onde as pessoas param).
-- Rode DEPOIS de estatisticas.sql. Cole tudo no Supabase em: SQL Editor > New query > Run.

-- o jogo passa a anotar também "marco" (ex.: terminou o tutorial, primeira vitória, usou convite)
alter table public.eventos drop constraint if exists eventos_tipo_check;
alter table public.eventos add constraint eventos_tipo_check check (tipo in ('abriu', 'partida', 'marco'));

-- 3) Funil: de cada 100 aparelhos que abriram o jogo, quantos chegaram a cada marco
create or replace view public.painel_funil with (security_invoker = true) as
with total as (select count(distinct aparelho) as n from public.eventos where tipo = 'abriu')
select e.dados->>'nome' as marco,
       count(distinct e.aparelho) as aparelhos,
       round(100.0 * count(distinct e.aparelho) / nullif((select n from total), 0), 1) as pct_de_quem_abriu
from public.eventos e
where e.tipo = 'marco'
group by 1
order by 2 desc;

-- 4) Marcos por dia (ex.: quantos compartilharam, quantos voltaram depois de 3 dias, quantos avaliaram)
create or replace view public.painel_marcos_por_dia with (security_invoker = true) as
select (criado at time zone 'America/Sao_Paulo')::date as dia, dados->>'nome' as marco, count(*) as vezes, count(distinct aparelho) as aparelhos
from public.eventos where tipo = 'marco'
group by 1, 2 order by 1 desc, 3 desc;
