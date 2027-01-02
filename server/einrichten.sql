-- Kronk Game: Klassenräume, Nicknames und Spielercodes
-- Einmal in Supabase unter "SQL Editor" einfügen und mit "Run" starten.
-- Vorher HIER-DEN-LEHRKRAEFTECODE ersetzen. Erneutes Ausführen schadet nicht und setzt nur den Code neu.
-- Die Tabellen liegen in einem eigenen Bereich, den das Internet nicht erreicht.
-- Das Spiel darf nur die Funktionen kronk_... am Ende aufrufen.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists kronk;
revoke all on schema kronk from public, anon, authenticated;

create table if not exists kronk.zugang (nur boolean primary key default true check (nur), pruefwert text not null);
insert into kronk.zugang (pruefwert) values (extensions.crypt(upper(trim('HIER-DEN-LEHRKRAEFTECODE')), extensions.gen_salt('bf', 8)))
  on conflict (nur) do update set pruefwert = excluded.pruefwert;

-- Der Nickname besteht aus zwei Nummern einer festen Wortliste
create table if not exists kronk.spieler (
  code text primary key, id uuid not null unique default gen_random_uuid(),
  wort_a int not null, wort_b int not null, stil int[] not null,
  sterne int not null default 0, gold boolean not null default false, zuletzt timestamptz not null default now());
create table if not exists kronk.raum (
  code text primary key, leitung text not null, show text not null, gold boolean not null default false,
  status text not null default 'warten' check (status in ('warten', 'laeuft', 'ende')),
  durchgang int not null default 0, angelegt timestamptz not null default now());
create table if not exists kronk.teilnahme (
  raum text not null references kronk.raum on delete cascade, spieler uuid not null references kronk.spieler (id) on delete cascade,
  runden int not null default 0, zeit numeric(7, 1) not null default 0, fehler int not null default 0, fertig boolean not null default false,
  primary key (raum, spieler));
alter table kronk.zugang enable row level security;
alter table kronk.spieler enable row level security;
alter table kronk.raum enable row level security;
alter table kronk.teilnahme enable row level security;

-- Zufallscode ohne verwechselbare Zeichen (kein 0/O, 1/I/L)
create or replace function kronk.zufall(p_laenge int) returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(b, i) % 31 + 1, 1), '')
  from (select extensions.gen_random_bytes(p_laenge) as b) z, generate_series(0, p_laenge - 1) i $$;
create or replace function kronk.zahl(p int, p_max int) returns int language sql immutable set search_path = '' as $$
  select least(greatest(coalesce(p, 0), 0), p_max) $$;
create or replace function kronk.stil(p int[]) returns int[] language sql immutable set search_path = '' as $$
  select array(select least(greatest(coalesce(p[i], 0), 0), 30) from generate_series(1, 6) i order by i) $$;
-- Räume verschwinden nach einem Tag, unbenutzte Figuren nach sechs Monaten (jeweils beim nächsten Gebrauch)
create or replace function kronk.aufraeumen() returns void language sql set search_path = '' as $$
  delete from kronk.raum where angelegt < now() - interval '1 day';
  delete from kronk.spieler where zuletzt < now() - interval '6 months' $$;
create or replace function kronk.zeige(s kronk.spieler) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'a', s.wort_a, 'b', s.wort_b, 'stil', s.stil, 'sterne', s.sterne, 'gold', s.gold) $$;

create or replace function public.kronk_spieler_neu(p_a int, p_b int, p_stil int[], p_sterne int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s kronk.spieler;
begin
  perform kronk.aufraeumen();
  if (select count(*) from kronk.spieler) >= 5000 then raise exception 'VOLL'; end if;
  insert into kronk.spieler (code, wort_a, wort_b, stil, sterne)
    values (kronk.zufall(8), kronk.zahl(p_a, 99), kronk.zahl(p_b, 99), kronk.stil(p_stil), kronk.zahl(p_sterne, 9999)) returning * into s;
  return kronk.zeige(s) || jsonb_build_object('code', s.code);
end $$;

create or replace function public.kronk_spieler_holen(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s kronk.spieler;
begin
  update kronk.spieler set zuletzt = now() where code = upper(p_code) returning * into s;
  if not found then raise exception 'SPIELER_FEHLT'; end if;
  return kronk.zeige(s);
end $$;

create or replace function public.kronk_spieler_sichern(p_code text, p_a int, p_b int, p_stil int[], p_sterne int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s kronk.spieler;
begin
  update kronk.spieler set wort_a = kronk.zahl(p_a, 99), wort_b = kronk.zahl(p_b, 99), stil = kronk.stil(p_stil),
    sterne = greatest(sterne, kronk.zahl(p_sterne, 9999)), zuletzt = now() where code = upper(p_code) returning * into s;
  if not found then raise exception 'SPIELER_FEHLT'; end if;
  return kronk.zeige(s);
end $$;

create or replace function public.kronk_spieler_loeschen(p_code text) returns void
language sql security definer set search_path = '' as $$ delete from kronk.spieler where code = upper(p_code) $$;

create or replace function public.kronk_raum_oeffnen(p_lehrercode text, p_show text, p_gold boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r kronk.raum;
begin
  if not exists (select 1 from kronk.zugang z where z.pruefwert = extensions.crypt(upper(trim(left(p_lehrercode, 64))), z.pruefwert)) then
    perform pg_sleep(0.5); raise exception 'CODE_FALSCH'; -- bremst Ausprobieren
  end if;
  perform kronk.aufraeumen();
  insert into kronk.raum (code, leitung, show, gold)
    values (kronk.zufall(4), kronk.zufall(24), left(p_show, 120), coalesce(p_gold, false)) returning * into r;
  return jsonb_build_object('raum', r.code, 'leitung', r.leitung);
end $$;

-- p_aktion: start (neuer Durchgang), ende (Siegerehrung), warten (andere Show), schliessen
create or replace function public.kronk_raum_steuern(p_raum text, p_leitung text, p_aktion text, p_show text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from kronk.raum where code = upper(p_raum) and leitung = p_leitung for update;
  if not found then raise exception 'RAUM_FEHLT'; end if;
  if p_aktion = 'schliessen' then delete from kronk.raum where code = upper(p_raum);
  elsif p_aktion = 'start' then
    update kronk.teilnahme set runden = 0, zeit = 0, fehler = 0, fertig = false where raum = upper(p_raum);
    update kronk.raum set status = 'laeuft', durchgang = durchgang + 1 where code = upper(p_raum);
  elsif p_aktion = 'ende' then update kronk.raum set status = 'ende' where code = upper(p_raum);
  elsif p_aktion = 'warten' then update kronk.raum set status = 'warten', show = left(coalesce(p_show, show), 120) where code = upper(p_raum);
  end if;
end $$;

create or replace function public.kronk_raum_beitreten(p_raum text, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from kronk.spieler where code = upper(p_code);
  if not found then raise exception 'SPIELER_FEHLT'; end if;
  perform 1 from kronk.raum where code = upper(p_raum) for update;
  if not found then raise exception 'RAUM_FEHLT'; end if;
  if exists (select 1 from kronk.teilnahme where raum = upper(p_raum) and spieler = v_id) then return; end if;
  if (select count(*) from kronk.teilnahme where raum = upper(p_raum)) >= 60 then raise exception 'RAUM_VOLL'; end if;
  insert into kronk.teilnahme (raum, spieler) values (upper(p_raum), v_id);
end $$;

-- Zählt nur die jeweils nächste Runde des laufenden Durchgangs. p_zeit ist die Gesamtzeit bis hierher
create or replace function public.kronk_ergebnis(p_raum text, p_code text, p_durchgang int, p_runde int, p_zeit numeric, p_fehler int, p_fertig boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_neu int;
begin
  select id into v_id from kronk.spieler where code = upper(p_code);
  update kronk.teilnahme t set runden = p_runde, zeit = least(greatest(p_zeit, t.zeit), 99999), fehler = kronk.zahl(p_fehler, 999), fertig = coalesce(p_fertig, false)
    from kronk.raum r where r.code = upper(p_raum) and r.durchgang = p_durchgang and t.raum = r.code and t.spieler = v_id and t.runden = p_runde - 1 and not t.fertig;
  get diagnostics v_neu = row_count;
  if v_neu > 0 and p_fertig then
    update kronk.spieler set gold = true where id = v_id and exists (select 1 from kronk.raum where code = upper(p_raum) and gold);
  end if;
end $$;

create or replace function public.kronk_raum_stand(p_raum text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r kronk.raum;
begin
  select * into r from kronk.raum where code = upper(p_raum);
  if not found then raise exception 'RAUM_FEHLT'; end if;
  return jsonb_build_object('status', r.status, 'show', r.show, 'durchgang', r.durchgang, 'gold', r.gold, 'spieler', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'a', s.wort_a, 'b', s.wort_b, 'stil', s.stil, 'runden', t.runden, 'zeit', t.zeit, 'fehler', t.fehler, 'fertig', t.fertig)
      order by t.fertig desc, t.runden desc, t.zeit, s.id)
    from kronk.teilnahme t join kronk.spieler s on s.id = t.spieler where t.raum = r.code), '[]'::jsonb));
end $$;

-- Eigene Namen: gelten nur in einem Raum, nur wenn die Lehrkraft sie dort erlaubt, und verschwinden mit dem Raum
alter table kronk.raum add column if not exists frei boolean not null default false;
alter table kronk.teilnahme add column if not exists name text;
alter table kronk.teilnahme add column if not exists gesperrt boolean not null default false;

-- p_aktion: start (neuer Durchgang), ende (Siegerehrung), warten (andere Show), namen_an, namen_aus, schliessen
create or replace function public.kronk_raum_steuern(p_raum text, p_leitung text, p_aktion text, p_show text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from kronk.raum where code = upper(p_raum) and leitung = p_leitung for update;
  if not found then raise exception 'RAUM_FEHLT'; end if;
  if p_aktion = 'schliessen' then delete from kronk.raum where code = upper(p_raum);
  elsif p_aktion = 'start' then
    update kronk.teilnahme set runden = 0, zeit = 0, fehler = 0, fertig = false where raum = upper(p_raum);
    update kronk.raum set status = 'laeuft', durchgang = durchgang + 1 where code = upper(p_raum);
  elsif p_aktion = 'ende' then update kronk.raum set status = 'ende' where code = upper(p_raum);
  elsif p_aktion = 'warten' then update kronk.raum set status = 'warten', show = left(coalesce(p_show, show), 120) where code = upper(p_raum);
  elsif p_aktion in ('namen_an', 'namen_aus') then update kronk.raum set frei = (p_aktion = 'namen_an') where code = upper(p_raum);
  end if;
end $$;

-- Höchstens 16 Zeichen, nur Buchstaben, Ziffern, Leerzeichen und Bindestrich. Leer heißt: wieder der Name aus der Liste
create or replace function public.kronk_name_setzen(p_raum text, p_code text, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from kronk.raum where code = upper(p_raum)) then raise exception 'RAUM_FEHLT'; end if;
  update kronk.teilnahme t set name = nullif(trim(left(trim(regexp_replace(regexp_replace(left(coalesce(p_name, ''), 200), '[^[:alnum:] -]', '', 'g'), ' +', ' ', 'g')), 16)), '')
    from kronk.raum r, kronk.spieler s
    where r.code = upper(p_raum) and r.frei and s.code = upper(p_code) and t.raum = r.code and t.spieler = s.id and not t.gesperrt;
  if not found then raise exception 'NAME_GESPERRT'; end if;
end $$;
-- Die Lehrkraft entfernt einen Namen. Diese Figur kann in diesem Raum keinen neuen mehr eingeben
create or replace function public.kronk_name_entfernen(p_raum text, p_leitung text, p_spieler uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from kronk.raum where code = upper(p_raum) and leitung = p_leitung) then raise exception 'RAUM_FEHLT'; end if;
  update kronk.teilnahme set name = null, gesperrt = true where raum = upper(p_raum) and spieler = p_spieler;
end $$;

create or replace function public.kronk_raum_stand(p_raum text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r kronk.raum;
begin
  select * into r from kronk.raum where code = upper(p_raum);
  if not found then raise exception 'RAUM_FEHLT'; end if;
  return jsonb_build_object('status', r.status, 'show', r.show, 'durchgang', r.durchgang, 'gold', r.gold, 'frei', r.frei, 'spieler', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'a', s.wort_a, 'b', s.wort_b, 'stil', s.stil, 'runden', t.runden, 'zeit', t.zeit, 'fehler', t.fehler, 'fertig', t.fertig,
        'name', case when r.frei then t.name end, 'gesperrt', t.gesperrt)
      order by t.fertig desc, t.runden desc, t.zeit, s.id)
    from kronk.teilnahme t join kronk.spieler s on s.id = t.spieler where t.raum = r.code), '[]'::jsonb));
end $$;

-- Live-Show: laufender Spielstand für die Strecke am Smartboard und für die Mitschüler als Gegner
-- weit = geschaffte Runden plus Anteil der laufenden Runde, patzer = Fehler bisher
alter table kronk.raum add column if not exists beginn timestamptz;
alter table kronk.teilnahme add column if not exists weit numeric(6, 3) not null default 0;
alter table kronk.teilnahme add column if not exists patzer int not null default 0;

-- p_aktion: start (neuer Durchgang mit Countdown), ende (Siegerehrung), warten (andere Show), namen_an, namen_aus, schliessen
create or replace function public.kronk_raum_steuern(p_raum text, p_leitung text, p_aktion text, p_show text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from kronk.raum where code = upper(p_raum) and leitung = p_leitung for update;
  if not found then raise exception 'RAUM_FEHLT'; end if;
  if p_aktion = 'schliessen' then delete from kronk.raum where code = upper(p_raum);
  elsif p_aktion = 'start' then
    update kronk.teilnahme set runden = 0, zeit = 0, fehler = 0, fertig = false, weit = 0, patzer = 0 where raum = upper(p_raum);
    update kronk.raum set status = 'laeuft', durchgang = durchgang + 1, beginn = now() + interval '8 seconds' where code = upper(p_raum);
  elsif p_aktion = 'ende' then update kronk.raum set status = 'ende' where code = upper(p_raum);
  elsif p_aktion = 'warten' then update kronk.raum set status = 'warten', show = left(coalesce(p_show, show), 120) where code = upper(p_raum);
  elsif p_aktion in ('namen_an', 'namen_aus') then update kronk.raum set frei = (p_aktion = 'namen_an') where code = upper(p_raum);
  end if;
end $$;

create or replace function public.kronk_raum_stand(p_raum text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r kronk.raum;
begin
  select * into r from kronk.raum where code = upper(p_raum);
  if not found then raise exception 'RAUM_FEHLT'; end if;
  return jsonb_build_object('status', r.status, 'show', r.show, 'durchgang', r.durchgang, 'gold', r.gold, 'frei', r.frei, 'live', true,
    'noch', case when r.status = 'laeuft' then greatest(0, round(extract(epoch from r.beginn - now())::numeric, 2)) else 0 end, 'spieler', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'a', s.wort_a, 'b', s.wort_b, 'stil', s.stil, 'runden', t.runden, 'zeit', t.zeit, 'fehler', t.fehler, 'fertig', t.fertig,
        'weit', greatest(t.weit, t.runden), 'patzer', t.patzer, 'name', case when r.frei then t.name end, 'gesperrt', t.gesperrt)
      order by t.fertig desc, t.runden desc, t.zeit, s.id)
    from kronk.teilnahme t join kronk.spieler s on s.id = t.spieler where t.raum = r.code), '[]'::jsonb));
end $$;

-- Meldet den eigenen Stand und liefert den der anderen gleich mit: [id, weit, patzer, fertig]
create or replace function public.kronk_live(p_raum text, p_code text, p_durchgang int, p_weit numeric, p_patzer int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r kronk.raum;
begin
  select * into r from kronk.raum where code = upper(p_raum);
  if not found then raise exception 'RAUM_FEHLT'; end if;
  update kronk.teilnahme t set weit = least(greatest(coalesce(p_weit, 0), t.weit, t.runden), t.runden + 1), patzer = greatest(t.patzer, kronk.zahl(p_patzer, 999))
    from kronk.spieler s where s.code = upper(p_code) and t.raum = r.code and t.spieler = s.id and r.status = 'laeuft' and r.durchgang = p_durchgang and not t.fertig;
  return jsonb_build_object('durchgang', r.durchgang, 'spieler', coalesce((
    select jsonb_agg(jsonb_build_array(t.spieler, greatest(t.weit, t.runden), t.patzer, t.fertig)) from kronk.teilnahme t where t.raum = r.code), '[]'::jsonb));
end $$;

-- Teams: 0 heißt ohne Teams, sonst zwei bis vier. Die Verteilung ist zufällig und immer gleich groß bis auf eine Figur
alter table kronk.raum add column if not exists teams int not null default 0;
alter table kronk.teilnahme add column if not exists team int;

-- p_aktion: start (neuer Durchgang mit Countdown), ende (Siegerehrung), warten (andere Show), namen_an, namen_aus, teams (p_show = Anzahl, mischt neu), schliessen
create or replace function public.kronk_raum_steuern(p_raum text, p_leitung text, p_aktion text, p_show text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_teams int;
begin
  perform 1 from kronk.raum where code = upper(p_raum) and leitung = p_leitung for update;
  if not found then raise exception 'RAUM_FEHLT'; end if;
  if p_aktion = 'schliessen' then delete from kronk.raum where code = upper(p_raum);
  elsif p_aktion = 'start' then
    update kronk.teilnahme set runden = 0, zeit = 0, fehler = 0, fertig = false, weit = 0, patzer = 0 where raum = upper(p_raum);
    update kronk.raum set status = 'laeuft', durchgang = durchgang + 1, beginn = now() + interval '8 seconds' where code = upper(p_raum);
  elsif p_aktion = 'ende' then update kronk.raum set status = 'ende' where code = upper(p_raum);
  elsif p_aktion = 'warten' then update kronk.raum set status = 'warten', show = left(coalesce(p_show, show), 120) where code = upper(p_raum);
  elsif p_aktion in ('namen_an', 'namen_aus') then update kronk.raum set frei = (p_aktion = 'namen_an') where code = upper(p_raum);
  elsif p_aktion = 'teams' then
    v_teams := case when p_show in ('2', '3', '4') then p_show::int else 0 end;
    update kronk.raum set teams = v_teams where code = upper(p_raum) and status <> 'laeuft';
    if found then
      update kronk.teilnahme t set team = case when v_teams > 0 then x.nr % v_teams end
        from (select spieler, (row_number() over (order by random()) - 1)::int as nr from kronk.teilnahme where raum = upper(p_raum)) x
        where t.raum = upper(p_raum) and t.spieler = x.spieler;
    end if;
  end if;
end $$;

-- Wer später kommt, landet im kleinsten Team
create or replace function public.kronk_raum_beitreten(p_raum text, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_teams int; v_team int;
begin
  select id into v_id from kronk.spieler where code = upper(p_code);
  if not found then raise exception 'SPIELER_FEHLT'; end if;
  select teams into v_teams from kronk.raum where code = upper(p_raum) for update;
  if not found then raise exception 'RAUM_FEHLT'; end if;
  if exists (select 1 from kronk.teilnahme where raum = upper(p_raum) and spieler = v_id) then return; end if;
  if (select count(*) from kronk.teilnahme where raum = upper(p_raum)) >= 60 then raise exception 'RAUM_VOLL'; end if;
  if v_teams > 0 then
    select g.nr into v_team from generate_series(0, v_teams - 1) as g(nr)
      order by (select count(*) from kronk.teilnahme t where t.raum = upper(p_raum) and t.team = g.nr), g.nr limit 1;
  end if;
  insert into kronk.teilnahme (raum, spieler, team) values (upper(p_raum), v_id, v_team);
end $$;

create or replace function public.kronk_raum_stand(p_raum text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r kronk.raum;
begin
  select * into r from kronk.raum where code = upper(p_raum);
  if not found then raise exception 'RAUM_FEHLT'; end if;
  return jsonb_build_object('status', r.status, 'show', r.show, 'durchgang', r.durchgang, 'gold', r.gold, 'frei', r.frei, 'live', true, 'teams', r.teams,
    'noch', case when r.status = 'laeuft' then greatest(0, round(extract(epoch from r.beginn - now())::numeric, 2)) else 0 end, 'spieler', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'a', s.wort_a, 'b', s.wort_b, 'stil', s.stil, 'runden', t.runden, 'zeit', t.zeit, 'fehler', t.fehler, 'fertig', t.fertig,
        'weit', greatest(t.weit, t.runden), 'patzer', t.patzer, 'name', case when r.frei then t.name end, 'gesperrt', t.gesperrt, 'team', case when r.teams > 0 then t.team end)
      order by t.fertig desc, t.runden desc, t.zeit, s.id)
    from kronk.teilnahme t join kronk.spieler s on s.id = t.spieler where t.raum = r.code), '[]'::jsonb));
end $$;

revoke all on all tables in schema kronk from public, anon, authenticated;
revoke execute on all functions in schema kronk from public, anon, authenticated;
do $$ declare f record; begin
  for f in select p.oid::regprocedure as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'kronk\_%' loop
    execute format('revoke execute on function %s from public', f.name);
    execute format('grant execute on function %s to anon, authenticated', f.name);
  end loop;
end $$;
notify pgrst, 'reload schema';
select 'Fertig. Kronk Game ist eingerichtet.' as ergebnis;
