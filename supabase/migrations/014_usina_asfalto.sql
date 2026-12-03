-- ==========================================
-- MIGRAÇÃO 014: Módulo Usina de Asfalto + perfil "Usina (operador)"
-- Rode no SQL Editor do Supabase DEPOIS da 013. Pode rodar mais de uma vez.
-- ==========================================

-- 1) Perfil "usina"
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin','gestor','portaria','diretoria','gestor_contratos','gestor_orcamentos','financeiro','suprimentos','usina'));

-- 2) Tabelas
create table if not exists public.usina_insumos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  unit text not null default 't',
  min_stock numeric default 0,
  created_at timestamptz default now()
);

create table if not exists public.usina_tracos (
  id uuid primary key default gen_random_uuid(),
  product_name text not null,
  items jsonb not null default '[]'::jsonb,      -- [{insumoId, perTon}]
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.usina_entradas (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  insumo_id uuid references public.usina_insumos(id) on delete restrict,
  quantity numeric not null,
  supplier_name text,
  invoice text,
  ticket text,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.usina_producoes (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  shift text,
  traco_id uuid references public.usina_tracos(id) on delete set null,
  product_name text not null,
  tons numeric not null,
  consumo jsonb not null default '[]'::jsonb,    -- [{insumoId, esperado, real}]
  operator_name text,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.usina_expedicoes (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  product_name text not null,
  project_id uuid references public.projects(id) on delete set null,
  tons numeric not null,
  ticket text,
  plate text,
  notes text,
  created_at timestamptz default now()
);

-- 3) Segurança: leitura para quem acompanha, gravação para quem opera
do $$
declare t text;
begin
  foreach t in array array['usina_insumos','usina_tracos','usina_entradas','usina_producoes','usina_expedicoes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_read" on public.%I', t, t);
    execute format('create policy "%s_read" on public.%I for select using (public.current_role() in (''admin'',''gestor'',''diretoria'',''usina''))', t, t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Cadastros (insumos e traços): só Administrador e Gestor de Obras
drop policy if exists "usina_insumos_write" on public.usina_insumos;
create policy "usina_insumos_write" on public.usina_insumos for all
  using (public.current_role() in ('admin','gestor'))
  with check (public.current_role() in ('admin','gestor'));
drop policy if exists "usina_tracos_write" on public.usina_tracos;
create policy "usina_tracos_write" on public.usina_tracos for all
  using (public.current_role() in ('admin','gestor'))
  with check (public.current_role() in ('admin','gestor'));

-- Lançamentos: o operador lança; só Administrador e Gestor excluem ou corrigem
do $$
declare t text;
begin
  foreach t in array array['usina_entradas','usina_producoes','usina_expedicoes'] loop
    execute format('drop policy if exists "%s_insert" on public.%I', t, t);
    execute format('create policy "%s_insert" on public.%I for insert with check (public.current_role() in (''admin'',''gestor'',''usina''))', t, t);
    execute format('drop policy if exists "%s_manage" on public.%I', t, t);
    execute format('create policy "%s_manage" on public.%I for all using (public.current_role() in (''admin'',''gestor'')) with check (public.current_role() in (''admin'',''gestor''))', t, t);
  end loop;
end $$;

-- 4) O operador precisa ver o nome das obras (destino das cargas) e dos fornecedores
drop policy if exists "projects_usina_read" on public.projects;
create policy "projects_usina_read" on public.projects for select
  using (public.current_role() = 'usina');
drop policy if exists "suppliers_usina_read" on public.suppliers;
create policy "suppliers_usina_read" on public.suppliers for select
  using (public.current_role() = 'usina');
