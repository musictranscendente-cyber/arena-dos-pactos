-- Cosmic Citadel: convite de amigos (indicação).
-- Cole tudo isto no Supabase em: SQL Editor > New query > Run.
--
-- Como funciona:
-- - cada conta tem um código de 6 letras (criado na primeira vez que abre a aba Amigos);
-- - o amigo novo digita o código (uma vez só, e não pode ser o próprio);
-- - depois que o amigo jogar 3 partidas, o jogo dele confirma o convite: ele ganha o prêmio na hora;
-- - quem convidou pega os prêmios pelos amigos confirmados (cada amigo conta uma vez só).
-- Tudo passa por funções do banco: o jogo não consegue gravar nas tabelas direto.

create table if not exists public.convite_codigos (
  id uuid primary key references auth.users (id) on delete cascade,
  codigo text not null unique check (codigo ~ '^[A-Z2-9]{6}$'),
  criado timestamptz not null default now()
);

create table if not exists public.convites (
  -- quem foi convidado (só pode usar um código na vida)
  convidado uuid primary key references auth.users (id) on delete cascade,
  padrinho uuid not null references auth.users (id) on delete cascade,
  criado timestamptz not null default now(),
  confirmado timestamptz,
  -- quem convidou já pegou o prêmio por este amigo
  pago boolean not null default false,
  check (convidado <> padrinho)
);
create index if not exists convites_padrinho on public.convites (padrinho);

alter table public.convite_codigos enable row level security;
alter table public.convites enable row level security;
-- sem políticas: ninguém lê nem grava direto; só pelas funções abaixo

-- Meu código (cria na primeira vez) e como estão os meus convites.
create or replace function public.convite_meu() returns json
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := auth.uid();
  cod text;
  letras text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
begin
  if eu is null then raise exception 'convite: precisa de conta'; end if;
  select codigo into cod from convite_codigos where id = eu;
  while cod is null loop
    cod := '';
    for i in 1..6 loop cod := cod || substr(letras, 1 + floor(random() * length(letras))::int, 1); end loop;
    begin
      insert into convite_codigos (id, codigo) values (eu, cod);
    exception when unique_violation then cod := null;
    end;
  end loop;
  return json_build_object(
    'codigo', cod,
    'confirmados', (select count(*) from convites where padrinho = eu and confirmado is not null),
    'pendentes', (select count(*) from convites where padrinho = eu and confirmado is null),
    'aPagar', (select count(*) from convites where padrinho = eu and confirmado is not null and not pago),
    'usei', exists (select 1 from convites where convidado = eu),
    'confirmei', exists (select 1 from convites where convidado = eu and confirmado is not null)
  );
end $$;

-- O amigo novo digita o código de quem o convidou.
create or replace function public.convite_usar(cod text) returns text
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := auth.uid();
  dono uuid;
begin
  if eu is null then return 'conta'; end if;
  select id into dono from convite_codigos where codigo = upper(trim(cod));
  if dono is null then return 'invalido'; end if;
  if dono = eu then return 'proprio'; end if;
  if exists (select 1 from convites where convidado = eu) then return 'ja'; end if;
  -- só vale para contas novas (criadas há no máximo 7 dias)
  if (select created_at from auth.users where id = eu) < now() - interval '7 days' then return 'antiga'; end if;
  insert into convites (convidado, padrinho) values (eu, dono);
  return 'ok';
end $$;

-- O amigo jogou as 3 partidas: confirma (uma vez). Devolve true se confirmou agora (o jogo dá o prêmio dele).
create or replace function public.convite_confirmar() returns boolean
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := auth.uid();
  n int;
begin
  if eu is null then return false; end if;
  update convites set confirmado = now() where convidado = eu and confirmado is null
    and criado < now() - interval '2 minutes';
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- Quem convidou pega os prêmios: marca os amigos confirmados ainda não pagos e devolve quantos eram.
create or replace function public.convite_pegar() returns int
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := auth.uid();
  n int;
begin
  if eu is null then return 0; end if;
  update convites set pago = true where padrinho = eu and confirmado is not null and not pago;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.convite_meu() from public, anon;
revoke all on function public.convite_usar(text) from public, anon;
revoke all on function public.convite_confirmar() from public, anon;
revoke all on function public.convite_pegar() from public, anon;
grant execute on function public.convite_meu() to authenticated;
grant execute on function public.convite_usar(text) to authenticated;
grant execute on function public.convite_confirmar() to authenticated;
grant execute on function public.convite_pegar() to authenticated;
