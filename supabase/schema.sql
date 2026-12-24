-- Monthwise: Datenbank-Schema für Supabase
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und ausführen. Mehrfaches Ausführen ist unschädlich.
--
-- Sicherheitskonzept:
--   * Der "anon key" im Frontend ist öffentlich. Schutz entsteht allein durch Row Level Security (RLS):
--     Jede Zeile gehört genau einem Nutzer (user_id), und nur dieser darf sie lesen oder ändern.
--   * Nicht angemeldete Nutzer (Rolle "anon") haben keinerlei Zugriff auf die Tabellen.
--   * Einträge können nur auf eigene Kategorien und Sparziele verweisen (zusammengesetzte Fremdschlüssel).
--   * delete_my_account() löscht das eigene Konto inkl. aller Daten (DSGVO Art. 17).

-- ---------------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------------

create table if not exists public.categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  icon text not null default '📦' check (char_length(icon) <= 16),
  color text not null default '#64748b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  kind text not null default 'expense' check (kind in ('expense', 'income')),
  budget numeric(12, 2) check (budget is null or budget >= 0),
  sort integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.transactions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'income')),
  amount numeric(12, 2) not null check (amount >= 0 and amount < 1000000000),
  category_id uuid,
  date date not null,
  note text not null default '' check (char_length(note) <= 200),
  updated_at timestamptz not null default now(),
  -- Verweis nur auf Kategorien desselben Nutzers; beim Löschen der Kategorie bleibt der Eintrag erhalten
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id)
);

create table if not exists public.savings_goals (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  icon text not null default '🎯' check (char_length(icon) <= 16),
  target_amount numeric(12, 2) not null check (target_amount > 0 and target_amount < 1000000000),
  -- Startbetrag; gebuchte Ein- und Auszahlungen sind Einträge mit savings_goal_id
  saved_amount numeric(12, 2) not null default 0 check (saved_amount >= 0 and saved_amount < 1000000000),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Ein Eintrag kann eine Ein- oder Auszahlung für ein eigenes Sparziel sein (nachträglich ergänzt, deshalb per alter table)
alter table public.transactions add column if not exists savings_goal_id uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_savings_goal_fkey') then
    -- Beim Löschen des Ziels bleibt der Eintrag erhalten, verliert aber die Verknüpfung
    alter table public.transactions add constraint transactions_savings_goal_fkey
      foreign key (savings_goal_id, user_id) references public.savings_goals (id, user_id) on delete set null (savings_goal_id);
  end if;
end $$;

-- Einstellungen, die auf allen Geräten gleich sind (höchstens eine Zeile pro Konto)
create table if not exists public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  primary_currency text not null default 'EUR' check (primary_currency in ('EUR', 'USD', 'GBP', 'CHF')),
  updated_at timestamptz not null default now()
);

-- Währungen (nachträglich ergänzt, vorher gespeicherte Beträge sind in Euro)
alter table public.categories add column if not exists budget_currency text not null default 'EUR'
  check (budget_currency in ('EUR', 'USD', 'GBP', 'CHF'));
alter table public.savings_goals add column if not exists currency text not null default 'EUR'
  check (currency in ('EUR', 'USD', 'GBP', 'CHF'));
-- Freiwilliges Zieldatum (nachträglich ergänzt)
alter table public.savings_goals add column if not exists target_date date;
-- amount ist der Betrag in der Primärwährung beim Speichern, original_* der eingegebene Betrag in einer anderen Währung
alter table public.transactions add column if not exists currency text not null default 'EUR'
  check (currency in ('EUR', 'USD', 'GBP', 'CHF'));
alter table public.transactions add column if not exists original_amount numeric(12, 2)
  check (original_amount >= 0 and original_amount < 1000000000);
alter table public.transactions add column if not exists original_currency text
  check (original_currency in ('EUR', 'USD', 'GBP', 'CHF'));

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_original_complete') then
    alter table public.transactions add constraint transactions_original_complete
      check ((original_amount is null) = (original_currency is null));
  end if;
end $$;

create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);
create index if not exists transactions_category_idx on public.transactions (category_id);
create index if not exists categories_user_idx on public.categories (user_id);
create index if not exists savings_goals_user_idx on public.savings_goals (user_id);
create index if not exists transactions_savings_goal_idx on public.transactions (savings_goal_id);

-- ---------------------------------------------------------------------------
-- Zugriffsrechte und Row Level Security
-- ---------------------------------------------------------------------------

revoke all on public.categories, public.transactions, public.savings_goals, public.user_settings from anon;
grant select, insert, update, delete on public.categories, public.transactions, public.savings_goals, public.user_settings to authenticated;

alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.savings_goals enable row level security;
alter table public.user_settings enable row level security;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['categories', 'transactions', 'savings_goals', 'user_settings'] loop
    execute format('drop policy if exists "own rows: select" on public.%I', table_name);
    execute format('drop policy if exists "own rows: insert" on public.%I', table_name);
    execute format('drop policy if exists "own rows: update" on public.%I', table_name);
    execute format('drop policy if exists "own rows: delete" on public.%I', table_name);

    execute format('create policy "own rows: select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', table_name);
    execute format('create policy "own rows: insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', table_name);
    execute format('create policy "own rows: update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', table_name);
    execute format('create policy "own rows: delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', table_name);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Konto löschen (Recht auf Löschung, DSGVO Art. 17)
-- ---------------------------------------------------------------------------

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  -- Kategorien, Einträge und Sparziele werden über "on delete cascade" mitgelöscht
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- Live-Synchronisierung zwischen Geräten (Supabase Realtime beachtet RLS)
-- ---------------------------------------------------------------------------

alter table public.categories replica identity full;
alter table public.transactions replica identity full;
alter table public.savings_goals replica identity full;
alter table public.user_settings replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.categories;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.transactions;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.savings_goals;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.user_settings;
  exception when duplicate_object then null;
  end;
end $$;
