-- Prüft die Zugriffsregeln (Row Level Security) aus schema.sql.
-- Ausführen: siehe README, Abschnitt "Datenbank-Tests". Bricht beim ersten Fehler ab.

\set ON_ERROR_STOP on

insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b');

create function pg_temp.act_as(user_id text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', user_id, false);
$$;

-- Nutzer A legt Daten an
set role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.categories (id, name) values ('10000000-0000-0000-0000-00000000000a', 'Lebensmittel A');
insert into public.transactions (id, amount, category_id, date)
  values ('20000000-0000-0000-0000-00000000000a', 12.5, '10000000-0000-0000-0000-00000000000a', '2026-12-01');
insert into public.savings_goals (id, name, target_amount, saved_amount)
  values ('30000000-0000-0000-0000-00000000000a', 'Urlaub A', 1500, 200);
insert into public.transactions (id, amount, date, savings_goal_id)
  values ('20000000-0000-0000-0000-0000000000a2', 50, '2026-12-02', '30000000-0000-0000-0000-00000000000a');

insert into public.user_settings (primary_currency) values ('USD');

-- Nutzer B legt Daten an
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into public.categories (id, name) values ('10000000-0000-0000-0000-00000000000b', 'Lebensmittel B');

do $$
begin
  -- 1. B sieht keine Daten von A
  assert (select count(*) from public.transactions) = 0, 'B darf die Einträge von A nicht sehen';
  assert (select count(*) from public.categories) = 1, 'B darf nur die eigene Kategorie sehen';
  assert (select count(*) from public.savings_goals) = 0, 'B darf die Sparziele von A nicht sehen';

  assert (select count(*) from public.user_settings) = 0, 'B darf die Einstellungen von A nicht sehen';

  -- 2. B kann Daten von A weder ändern noch löschen (betrifft 0 Zeilen)
  update public.transactions set amount = 0 where id = '20000000-0000-0000-0000-00000000000a';
  delete from public.categories where id = '10000000-0000-0000-0000-00000000000a';
  update public.savings_goals set saved_amount = 0 where id = '30000000-0000-0000-0000-00000000000a';
  delete from public.savings_goals where id = '30000000-0000-0000-0000-00000000000a';
  update public.user_settings set primary_currency = 'GBP' where user_id = '00000000-0000-0000-0000-00000000000a';
  delete from public.user_settings where user_id = '00000000-0000-0000-0000-00000000000a';

  -- 3. B kann keine Zeilen im Namen von A anlegen
  begin
    insert into public.categories (id, user_id, name)
      values ('10000000-0000-0000-0000-0000000000ff', '00000000-0000-0000-0000-00000000000a', 'untergeschoben');
    raise exception 'B konnte eine Kategorie für A anlegen';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.savings_goals (id, user_id, name, target_amount)
      values ('30000000-0000-0000-0000-0000000000ff', '00000000-0000-0000-0000-00000000000a', 'untergeschoben', 1);
    raise exception 'B konnte ein Sparziel für A anlegen';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.user_settings (user_id, primary_currency) values ('00000000-0000-0000-0000-00000000000a', 'GBP')
      on conflict (user_id) do update set primary_currency = excluded.primary_currency;
    raise exception 'B konnte die Einstellungen von A überschreiben';
  exception when insufficient_privilege or unique_violation then null;
  end;

  -- 4. B kann nicht auf die Kategorie von A verweisen
  begin
    insert into public.transactions (id, amount, category_id, date)
      values ('20000000-0000-0000-0000-0000000000ff', 1, '10000000-0000-0000-0000-00000000000a', '2026-12-01');
    raise exception 'B konnte auf eine fremde Kategorie verweisen';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.transactions (id, amount, date, savings_goal_id)
      values ('20000000-0000-0000-0000-0000000000fe', 1, '2026-12-01', '30000000-0000-0000-0000-00000000000a');
    raise exception 'B konnte auf ein fremdes Sparziel verweisen';
  exception when foreign_key_violation then null;
  end;

  -- 5. B kann eine fremde ID nicht per Upsert übernehmen
  begin
    insert into public.transactions (id, amount, date) values ('20000000-0000-0000-0000-00000000000a', 1, '2026-12-01')
      on conflict (id) do update set amount = excluded.amount;
    raise exception 'B konnte einen Eintrag von A per Upsert überschreiben';
  exception when insufficient_privilege or unique_violation then null;
  end;
end $$;

-- Daten von A sind unverändert
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
do $$
begin
  assert (select amount from public.transactions where id = '20000000-0000-0000-0000-00000000000a') = 12.5, 'Eintrag von A wurde verändert';
  assert (select count(*) from public.categories) = 1, 'Kategorie von A wurde gelöscht';
  assert (select saved_amount from public.savings_goals where id = '30000000-0000-0000-0000-00000000000a') = 200,
    'Sparziel von A wurde verändert oder gelöscht';
  assert (select primary_currency from public.user_settings) = 'USD', 'Einstellungen von A wurden verändert oder gelöscht';
  assert (select currency from public.transactions where id = '20000000-0000-0000-0000-00000000000a') = 'EUR',
    'Einträge ohne Angabe sollten in Euro sein';
end $$;

-- Einstellungen speichern wie die App: ohne user_id, vorhandene Zeile wird ersetzt
insert into public.user_settings (primary_currency) values ('CHF')
  on conflict (user_id) do update set primary_currency = excluded.primary_currency;
do $$
begin
  assert (select primary_currency from public.user_settings) = 'CHF', 'Primärwährung wurde nicht gespeichert';
end $$;

-- Ungültige Währungsangaben werden von der Datenbank abgelehnt
do $$
begin
  begin
    insert into public.transactions (id, amount, date, currency)
      values ('20000000-0000-0000-0000-0000000000b1', 1, '2026-12-01', 'XXX');
    raise exception 'Unbekannte Währung wurde angenommen';
  exception when check_violation then null;
  end;
  begin
    insert into public.transactions (id, amount, date, original_amount)
      values ('20000000-0000-0000-0000-0000000000b2', 1, '2026-12-01', 5);
    raise exception 'Originalbetrag ohne Währung wurde angenommen';
  exception when check_violation then null;
  end;
end $$;

-- Das Zieldatum eines Sparziels ist freiwillig und lässt sich wieder entfernen
do $$
begin
  assert (select target_date from public.savings_goals where id = '30000000-0000-0000-0000-00000000000a') is null, 'Zieldatum ist nicht freiwillig';
  update public.savings_goals set target_date = '2027-07-01' where id = '30000000-0000-0000-0000-00000000000a';
  assert (select target_date from public.savings_goals where id = '30000000-0000-0000-0000-00000000000a') = '2027-07-01',
    'Zieldatum wurde nicht gespeichert';
  update public.savings_goals set target_date = null where id = '30000000-0000-0000-0000-00000000000a';
end $$;

-- Ungültige Sparziele werden von der Datenbank abgelehnt
do $$
begin
  begin
    insert into public.savings_goals (id, name, target_amount) values ('30000000-0000-0000-0000-0000000000a1', 'Ohne Ziel', 0);
    raise exception 'Sparziel ohne Zielbetrag wurde angenommen';
  exception when check_violation then null;
  end;
  begin
    insert into public.savings_goals (id, name, target_amount, saved_amount)
      values ('30000000-0000-0000-0000-0000000000a2', 'Negativ', 100, -1);
    raise exception 'Sparziel mit negativem Betrag wurde angenommen';
  exception when check_violation then null;
  end;
end $$;

-- 6. Gelöschte Kategorie: Eintrag bleibt, Kategorie wird entfernt
delete from public.categories where id = '10000000-0000-0000-0000-00000000000a';
do $$
begin
  assert (select category_id from public.transactions where id = '20000000-0000-0000-0000-00000000000a') is null,
    'Eintrag sollte nach Löschen der Kategorie ohne Kategorie bestehen bleiben';
end $$;

-- Gelöschtes Sparziel: gebuchter Eintrag bleibt, Verknüpfung wird entfernt
delete from public.savings_goals where id = '30000000-0000-0000-0000-00000000000a';
do $$
begin
  assert (select savings_goal_id from public.transactions where id = '20000000-0000-0000-0000-0000000000a2') is null,
    'Eintrag sollte nach Löschen des Sparziels ohne Verknüpfung bestehen bleiben';
end $$;

-- 7. Nicht angemeldet: kein Zugriff
reset role;
set role anon;
do $$
begin
  begin
    perform 1 from public.transactions;
    raise exception 'anon darf die Einträge nicht lesen';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.savings_goals;
    raise exception 'anon darf die Sparziele nicht lesen';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.user_settings;
    raise exception 'anon darf die Einstellungen nicht lesen';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 8. Konto löschen entfernt alle eigenen Daten, fremde bleiben
reset role;
set role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.delete_my_account();
reset role;
do $$
begin
  assert not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 'Konto A existiert noch';
  assert not exists (select 1 from public.transactions where user_id = '00000000-0000-0000-0000-00000000000a'), 'Daten von A existieren noch';
  assert not exists (select 1 from public.savings_goals where user_id = '00000000-0000-0000-0000-00000000000a'), 'Sparziele von A existieren noch';
  assert not exists (select 1 from public.user_settings where user_id = '00000000-0000-0000-0000-00000000000a'), 'Einstellungen von A existieren noch';
  assert exists (select 1 from public.categories where user_id = '00000000-0000-0000-0000-00000000000b'), 'Daten von B wurden mitgelöscht';
end $$;

\echo 'Alle RLS-Tests bestanden'
