-- Smile Creation: many customers, each with their own rented page.
-- Lives in its own schema (sc) next to the older proposal page (app). Everything goes through the functions below;
-- no table can be read or written directly from the browser.
create schema sc;
revoke all on schema sc from public;

create table sc.settings (one boolean primary key default true check (one), upi text not null default '', payee text not null default '', contact text not null default '',
  hours text not null default '', notice text not null default '', paused boolean not null default false);
insert into sc.settings default values;

create table sc.plans (id text primary key, days int not null, price int not null check (price between 0 and 100000), ord int not null);
insert into sc.plans values ('d1', 1, 29, 1), ('d3', 3, 49, 2), ('d7', 7, 79, 3), ('d15', 15, 99, 4), ('d30', 30, 129, 5), ('week', 9, 99, 6);

create table sc.designs (id text primary key, name text not null, line text not null, live boolean not null default true, ord int not null, badge text not null default '');
insert into sc.designs values
  ('love', 'Midnight cake', 'Your GF or BF blows out the candles and the whole page lights up.', true, 1, ''),
  ('film', 'Our film', 'A hand-painted film of the two of you. The last scene is your question.', true, 2, ''),
  ('week', 'Valentine week', 'Eight doors, one for each day from Rose Day to Valentine''s Day.', true, 3, ''),
  ('friend', 'Breaking news', 'Your best friend''s birthday, reported as a national emergency.', true, 4, ''),
  ('vote', 'Will she say yes?', 'Friends vote and leave tips while you count down to the proposal.', true, 5, '');

create table sc.pages (id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users on delete cascade, design text not null references sc.designs,
  data jsonb not null default '{}', slug text unique, key text not null default encode(extensions.gen_random_bytes(9), 'hex'),
  state text not null default 'draft' check (state in ('draft', 'wait', 'live', 'blocked')), plan text, want_at timestamptz, start_at timestamptz, end_at timestamptz,
  views int not null default 0, seen_at timestamptz, result text, result_at timestamptz, created_at timestamptz not null default now(), edited_at timestamptz not null default now());
create index on sc.pages (owner);

-- The payment record. It stays after the page is gone, for the owner's accounts.
create table sc.orders (id bigserial primary key, page uuid references sc.pages on delete set null, owner uuid references auth.users on delete set null, email text not null,
  design text not null, slug text not null, plan text not null, days int not null, amount int not null, utr text not null, receipt text, more boolean not null default false,
  state text not null default 'wait' check (state in ('wait', 'ok', 'no')), why text, created_at timestamptz not null default now(), done_at timestamptz);
create unique index one_utr on sc.orders (utr) where state <> 'no';
create index on sc.orders (page);

create table sc.notes (id bigserial primary key, page uuid not null references sc.pages on delete cascade, kind text not null, name text not null default '', body text not null default '',
  n int, shown boolean not null default false, voter uuid not null, ip text not null, at timestamptz not null default now());
create index on sc.notes (page, id);
create index on sc.notes (ip, at);
create table sc.marks (page uuid not null references sc.pages on delete cascade, kind text not null, voter uuid not null, ip text not null, val int not null, at timestamptz not null default now(), primary key (page, kind, voter));
create table sc.reports (id bigserial primary key, page uuid not null references sc.pages on delete cascade, why text not null, voter uuid not null, ip text not null, at timestamptz not null default now(), unique (page, voter));
create table sc.trash (page uuid primary key, at timestamptz not null default now()); -- pages whose files still have to be removed from storage
create table sc.log (id bigserial primary key, at timestamptz not null default now(), what text not null);

alter table sc.settings enable row level security; alter table sc.plans enable row level security; alter table sc.designs enable row level security;
alter table sc.pages enable row level security; alter table sc.orders enable row level security; alter table sc.notes enable row level security;
alter table sc.marks enable row level security; alter table sc.reports enable row level security; alter table sc.trash enable row level security; alter table sc.log enable row level security;

-- When a page goes (time over, deleted, account closed), nothing personal stays behind: its files go to the trash list,
-- and the payment record keeps only amount, design and dates. The UTR is scrambled, so it still can't be used twice.
create function sc.mash(p text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to('sc' || p, 'UTF8')), 'hex') $$;
create function sc.binned() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into sc.trash (page) values (old.id) on conflict do nothing;
  update sc.orders set email = '', slug = '', owner = null, receipt = null, utr = sc.mash(utr), why = null, done_at = coalesce(done_at, now()), state = case when state = 'wait' then 'no' else state end where page = old.id;
  if old.slug is not null then update sc.log set what = replace(what, '/' || old.slug, 'a deleted page') where what like '%/' || old.slug; end if;
  return old;
end $$;
create trigger binned before delete on sc.pages for each row execute function sc.binned();

-- ---------- sign-up ----------
-- Customers can now make accounts, so the old "only the owner" rule becomes "nobody else can take the owner's email".
create or replace function guard.only_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if lower(coalesce(new.email, '')) = 'sachi26698@gmail.com' and exists (select 1 from auth.users u where lower(u.email) = 'sachi26698@gmail.com' and u.id <> new.id) then raise exception 'not allowed'; end if;
  if tg_op = 'UPDATE' and lower(old.email) = 'sachi26698@gmail.com' and lower(coalesce(new.email, '')) <> 'sachi26698@gmail.com' then raise exception 'not allowed'; end if;
  if tg_op = 'UPDATE' and lower(coalesce(new.email, '')) = 'sachi26698@gmail.com' and lower(coalesce(old.email, '')) <> 'sachi26698@gmail.com' then raise exception 'not allowed'; end if;
  return new;
end $$;

-- ---------- files ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('pages', 'pages', true, 3145728, array['image/jpeg', 'audio/mpeg']), ('receipts', 'receipts', false, 1572864, array['image/jpeg']);
create function guard.sc_own(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from sc.pages p where p.id::text = split_part(p_name, '/', 1) and p.owner = auth.uid()) $$;
create function guard.sc_add(p_bucket text, p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select guard.sc_own(p_name) and case p_bucket
    when 'pages' then p_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|mp3)$'
      and (select count(*) < 16 and coalesce(sum((o.metadata->>'size')::bigint), 0) < 12582912 from storage.objects o where o.bucket_id = 'pages' and o.name like split_part(p_name, '/', 1) || '/%')
    when 'receipts' then p_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
      and (select count(*) < 8 from storage.objects o where o.bucket_id = 'receipts' and o.name like split_part(p_name, '/', 1) || '/%')
    else false end $$;
revoke execute on function guard.sc_own, guard.sc_add from public, anon;
grant execute on function guard.sc_own, guard.sc_add to authenticated;
create policy sc_add on storage.objects for insert to authenticated with check (bucket_id in ('pages', 'receipts') and guard.sc_add(bucket_id, name));
create policy sc_see on storage.objects for select to authenticated using ((bucket_id in ('pages', 'receipts') and guard.sc_own(name)) or (bucket_id = 'receipts' and guard.is_admin()));
create policy sc_del on storage.objects for delete to authenticated using (bucket_id = 'pages' and guard.sc_own(name));

-- ---------- small helpers ----------
create function sc.say(p_what text) returns void language sql set search_path = '' as $$ insert into sc.log (what) values (left(p_what, 200)) $$;
create function sc.slug_bad(p text) returns text language plpgsql stable set search_path = '' as $$
begin
  if p !~ '^[a-z0-9](-?[a-z0-9]){2,39}$' then return 'shape'; end if;
  if p ~ '^(admin|app|api|demo|page|index|home|terms|privacy|login|signup|help|support|pay|payment|img|fonts|designs|static|assets|smile|smile-creation|www|mail|test|sachin)$' then return 'taken'; end if;
  if exists (select 1 from sc.pages where slug = p) then return 'taken'; end if;
  if (select lvl from app.judge(replace(p, '-', ' '))) = 1 then return 'rude'; end if;
  return null;
end $$;
-- Valentine week runs 7 to 14 February; the page stays one more day.
create function sc.week_from(p timestamptz) returns timestamptz language sql immutable set search_path = '' as $$
  select make_timestamptz(y + case when make_timestamptz(y, 2, 16, 0, 0, 0, 'Asia/Kolkata') <= p then 1 else 0 end, 2, 7, 0, 0, 0, 'Asia/Kolkata')
  from (select extract(year from p at time zone 'Asia/Kolkata')::int y) x $$;
create function sc.gate(p_name text, p_body text) returns text language plpgsql set search_path = '' as $$
begin
  if (select lvl from app.judge(p_name || ' . ' || p_body)) = 1 then return 'rude'; end if;
  if (p_name || ' ' || p_body) ~* '(https?:|www\.|\.(com|in|net|org|me|ly|xyz|link)\M|\w@\w|\d([ -]?\d){8,})' then return 'link'; end if;
  return null;
end $$;

-- ---------- for everyone ----------
create function public.sc_home() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('plans', (select jsonb_agg(jsonb_build_object('id', id, 'days', days, 'price', price) order by ord) from sc.plans),
    'designs', (select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'line', line, 'badge', badge) order by ord) from sc.designs where live),
    'notice', s.notice, 'contact', s.contact, 'hours', s.hours, 'paused', s.paused, 'week', sc.week_from(now()), 'now', now()) from sc.settings s $$;

create function sc.view(p sc.pages, p_voter uuid, p_all boolean) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('state', 'live', 'design', p.design, 'start', p.start_at, 'end', p.end_at, 'now', now(), 'result', p.result,
    'data', case when p_all then p.data else jsonb_set(p.data, '{t}', coalesce((select jsonb_object_agg(k, v) from jsonb_each(p.data->'t') e(k, v) where k not like 'her\_%' and not (p.design = 'vote' and k = 'to')), '{}')) end,
    'votes', (select jsonb_build_object('a', jsonb_build_array(count(*) filter (where kind = 'a' and val = 1), count(*) filter (where kind = 'a' and val = 0)),
      'b', jsonb_build_array(count(*) filter (where kind = 'b' and val = 1), count(*) filter (where kind = 'b' and val = 0))) from sc.marks where page = p.id),
    'mine', (select coalesce(jsonb_object_agg(kind, val), '{}') from sc.marks where page = p.id and voter = p_voter),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'name', name, 'body', body, 'n', n) order by id desc), '[]') from (select * from sc.notes where page = p.id and shown order by id desc limit 120) x)) $$;

create function public.sc_page(p_slug text, p_voter uuid default null, p_count boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p sc.pages;
begin
  select * into p from sc.pages where slug = p_slug;
  if not found or p.state <> 'live' then return '{"state":"none"}'; end if;
  if now() < p.start_at then return jsonb_build_object('state', 'early', 'at', p.start_at, 'now', now(), 'design', p.design); end if;
  if now() >= p.end_at then return '{"state":"ended"}'; end if;
  if p_count then update sc.pages set views = views + 1, seen_at = coalesce(seen_at, now()) where id = p.id; end if;
  return sc.view(p, p_voter, false);
end $$;

-- The private link in "Will she say yes?": only the person with the key sees the letter and the question.
create function public.sc_her(p_slug text, p_key text, p_voter uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p sc.pages;
begin
  select * into p from sc.pages where slug = p_slug and key = p_key and state = 'live' and now() < end_at;
  if not found then return '{"state":"none"}'; end if;
  return sc.view(p, p_voter, true);
end $$;

create function public.sc_act(p_slug text, p_voter uuid, p_do text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare pg sc.pages; v_ip text := app.ip(); v_name text := left(app.tidy(p->>'name'), 30); v_body text := left(btrim(coalesce(p->>'body', '')), 400); v_kind text := p->>'kind'; e text; k int;
begin
  select * into pg from sc.pages where slug = p_slug and state = 'live' and now() between start_at and end_at;
  if not found then return '{"error":"none"}'; end if;
  if p_voter is null then return '{"error":"bad"}'; end if;
  if p_do = 'vote' then
    if v_kind not in ('a', 'b') or pg.design not in ('vote', 'friend') then return '{"error":"bad"}'; end if;
    if (select count(*) from sc.marks where page = pg.id and kind = v_kind and ip = v_ip and voter <> p_voter) >= 30 then return '{"error":"slow"}'; end if;
    insert into sc.marks values (pg.id, v_kind, p_voter, v_ip, case when (p->>'v')::int = 1 then 1 else 0 end) on conflict (page, kind, voter) do update set val = excluded.val, at = now();
  elsif p_do = 'count' then -- hugs, kisses, popped balloons: only the sender's total is kept
    if v_kind not in ('hug', 'kiss') then return '{"error":"bad"}'; end if;
    insert into sc.marks values (pg.id, v_kind, p_voter, v_ip, least(greatest((p->>'v')::int, 1), 50)) on conflict (page, kind, voter) do update set val = least(sc.marks.val + excluded.val, 9999), at = now();
  elsif p_do = 'note' then
    if v_kind not in ('tip', 'wish', 'reply', 'gift') or length(v_name) < 2 and v_kind <> 'reply' or v_body = '' and v_kind <> 'gift' then return '{"error":"bad"}'; end if;
    if (select count(*) from sc.notes where voter = p_voter and at > now() - interval '1 hour') >= 6 or (select count(*) from sc.notes where ip = v_ip and at > now() - interval '1 hour') >= 25
      or (select count(*) from sc.notes where page = pg.id) >= 500 then return '{"error":"slow"}'; end if;
    if v_kind <> 'reply' then e := sc.gate(v_name, v_body); if e is not null then return jsonb_build_object('error', e); end if; end if;
    k := case when v_kind = 'gift' then least(greatest((p->>'n')::int, 1), 100000) end;
    insert into sc.notes (page, kind, name, body, n, voter, ip) values (pg.id, v_kind, v_name, v_body, k, p_voter, v_ip);
  elsif p_do = 'answer' then
    if p->>'v' not in ('yes', 'talk') then return '{"error":"bad"}'; end if;
    if pg.design = 'vote' and pg.key is distinct from p->>'key' then return '{"error":"none"}'; end if;
    if pg.design not in ('vote', 'film', 'week') then return '{"error":"bad"}'; end if;
    update sc.pages set result = p->>'v', result_at = now() where id = pg.id;
  elsif p_do = 'report' then
    if (select count(*) from sc.reports where ip = v_ip and at > now() - interval '1 day') >= 10 then return '{"error":"slow"}'; end if;
    insert into sc.reports (page, why, voter, ip) values (pg.id, left(coalesce(p->>'why', ''), 300), p_voter, v_ip) on conflict do nothing;
  else return '{"error":"bad"}'; end if;
  return '{"ok":true}';
end $$;

-- ---------- for customers ----------
create function sc.me() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from auth.sessions s where s.user_id = auth.uid() and s.id::text = auth.jwt()->>'session_id') then raise exception 'login'; end if;
  return auth.uid();
end $$;

create function public.sc_me() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me();
begin
  return (select public.sc_home() || jsonb_build_object('email', (select email from auth.users where id = me), 'upi', s.upi, 'payee', s.payee,
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'design', p.design, 'state', p.state, 'slug', p.slug, 'key', p.key, 'plan', p.plan, 'want', p.want_at, 'start', p.start_at, 'end', p.end_at,
        'views', p.views, 'seen', p.seen_at, 'result', p.result, 'edited', p.edited_at, 'to', p.data->'t'->>'to', 'from', p.data->'t'->>'from', 'theme', p.data->>'theme',
        'wait', (select count(*) from sc.notes n where n.page = p.id and not n.shown and n.kind <> 'reply'), 'replies', (select count(*) from sc.notes n where n.page = p.id and n.kind = 'reply'),
        'order', (select jsonb_build_object('id', o.id, 'state', o.state, 'why', o.why, 'more', o.more, 'days', o.days, 'amount', o.amount, 'at', o.created_at) from sc.orders o where o.page = p.id order by o.id desc limit 1)
      ) order by p.created_at desc), '[]') from sc.pages p where p.owner = me)) from sc.settings s);
end $$;

create function public.sc_new(p_design text, p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me(); v uuid;
begin
  if not exists (select 1 from sc.designs where id = p_design and live) then return '{"error":"bad"}'; end if;
  if (select count(*) from sc.pages where owner = me and state = 'draft') >= 5 then return '{"error":"many"}'; end if;
  if pg_column_size(p_data) > 60000 or jsonb_typeof(p_data->'t') is distinct from 'object' then return '{"error":"big"}'; end if;
  insert into sc.pages (owner, design, data) values (me, p_design, p_data) returning id into v;
  return jsonb_build_object('id', v);
end $$;

create function public.sc_get(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me();
begin
  return coalesce((select jsonb_build_object('id', p.id, 'design', p.design, 'data', p.data, 'state', p.state, 'slug', p.slug, 'key', p.key, 'start', p.start_at, 'end', p.end_at, 'now', now(), 'views', p.views, 'seen', p.seen_at, 'result', p.result, 'result_at', p.result_at,
    'votes', sc.view(p, null, false)->'votes', 'hugs', (select coalesce(sum(val), 0) from sc.marks where page = p.id and kind = 'hug'), 'kisses', (select coalesce(sum(val), 0) from sc.marks where page = p.id and kind = 'kiss'),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'name', n.name, 'body', n.body, 'n', n.n, 'shown', n.shown, 'at', n.at) order by n.id desc), '[]') from sc.notes n where n.page = p.id))
    from sc.pages p where p.id = p_id and p.owner = me), '{"error":"none"}');
end $$;

create function public.sc_save(p_id uuid, p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me();
begin
  if pg_column_size(p_data) > 60000 or length(p_data::text) > 120000 or jsonb_typeof(p_data->'t') is distinct from 'object' then return '{"error":"big"}'; end if;
  update sc.pages set data = p_data, edited_at = now() where id = p_id and owner = me and state in ('draft', 'wait', 'live');
  return case when found then '{"ok":true}'::jsonb else '{"error":"none"}' end;
end $$;

create function public.sc_slug(p_slug text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin perform sc.me(); return jsonb_build_object('error', sc.slug_bad(p_slug)); end $$;

create function public.sc_pay(p_id uuid, p_plan text, p_slug text, p_want timestamptz, p_utr text, p_receipt text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me(); pg sc.pages; pl sc.plans; e text; v_more boolean;
begin
  if (select paused from sc.settings) then return '{"error":"paused"}'; end if;
  select * into pg from sc.pages where id = p_id and owner = me for update;
  if not found or pg.state = 'blocked' then return '{"error":"none"}'; end if;
  if exists (select 1 from sc.orders where page = pg.id and state = 'wait') then return '{"error":"wait"}'; end if;
  v_more := pg.state = 'live';
  select * into pl from sc.plans where id = p_plan;
  if not found or (pl.id = 'week') <> (pg.design = 'week' and not v_more) then return '{"error":"bad"}'; end if;
  if p_utr !~ '^\d{12}$' then return '{"error":"utr"}'; end if;
  if exists (select 1 from sc.orders where utr in (p_utr, sc.mash(p_utr)) and state <> 'no') then return '{"error":"used"}'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'receipts' and name = p_receipt and name like pg.id || '/%') then return '{"error":"receipt"}'; end if;
  if not v_more then
    if pg.slug is distinct from p_slug then e := sc.slug_bad(p_slug); if e is not null then return jsonb_build_object('error', e); end if; end if;
    if p_want > now() + interval '1 year' then return '{"error":"bad"}'; end if;
    update sc.pages set slug = p_slug, state = 'wait', plan = pl.id, want_at = p_want where id = pg.id;
  end if;
  insert into sc.orders (page, owner, email, design, slug, plan, days, amount, utr, receipt, more)
    values (pg.id, me, (select email from auth.users where id = me), pg.design, case when v_more then pg.slug else p_slug end, pl.id, pl.days, pl.price, p_utr, p_receipt, v_more);
  return '{"ok":true}';
exception when unique_violation then return '{"error":"taken"}';
end $$;

create function public.sc_note(p_note bigint, p_do text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me();
begin
  if p_do = 'ok' then update sc.notes n set shown = true from sc.pages p where n.id = p_note and p.id = n.page and p.owner = me and n.kind <> 'reply';
  elsif p_do = 'del' then delete from sc.notes n using sc.pages p where n.id = p_note and p.id = n.page and p.owner = me; end if;
  return case when found then '{"ok":true}'::jsonb else '{"error":"none"}' end;
end $$;

create function public.sc_del(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me();
begin
  if exists (select 1 from sc.orders where page = p_id and state = 'wait') then return '{"error":"wait"}'; end if;
  delete from sc.pages where id = p_id and owner = me;
  return case when found then '{"ok":true}'::jsonb else '{"error":"none"}' end;
end $$;

create function public.sc_leave() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := sc.me();
begin
  if (select email from auth.users where id = me) = 'sachi26698@gmail.com' then return '{"error":"bad"}'; end if;
  if exists (select 1 from sc.orders where owner = me and state = 'wait') then return '{"error":"wait"}'; end if;
  delete from auth.users where id = me;
  return '{"ok":true}';
end $$;

-- ---------- for the owner ----------
create function public.sc_admin() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not guard.is_admin() then raise exception 'not allowed'; end if;
  return (select jsonb_build_object('settings', to_jsonb(s) - 'one', 'now', now(),
    'plans', (select jsonb_agg(to_jsonb(x) order by ord) from sc.plans x),
    'designs', (select jsonb_agg(to_jsonb(d) || jsonb_build_object('sold', (select count(*) from sc.orders o where o.design = d.id and o.state = 'ok' and not o.more)) order by ord) from sc.designs d),
    'orders', (select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('want', (select want_at from sc.pages p where p.id = o.page), 'to', (select data->'t'->>'to' from sc.pages p where p.id = o.page), 'from', (select data->'t'->>'from' from sc.pages p where p.id = o.page)) order by (o.state = 'wait') desc, o.id desc), '[]')
      from (select * from sc.orders order by (state = 'wait') desc, id desc limit 300) o),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'design', p.design, 'state', p.state, 'slug', p.slug, 'start', p.start_at, 'end', p.end_at, 'views', p.views, 'to', p.data->'t'->>'to', 'from', p.data->'t'->>'from', 'email', u.email, 'edited', p.edited_at) order by p.created_at desc), '[]')
      from (select * from sc.pages order by created_at desc limit 300) p join auth.users u on u.id = p.owner),
    'users', (select count(*) from auth.users where email <> 'sachi26698@gmail.com'),
    'reports', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'why', r.why, 'at', r.at, 'page', r.page, 'slug', p.slug, 'state', p.state) order by r.id desc), '[]') from sc.reports r join sc.pages p on p.id = r.page),
    'days', (select jsonb_agg(jsonb_build_object('d', d::date, 'sum', (select coalesce(sum(amount), 0) from sc.orders o where o.state = 'ok' and (o.done_at at time zone 'Asia/Kolkata')::date = d::date)) order by d) from generate_series((now() at time zone 'Asia/Kolkata')::date - 13, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d),
    'total', (select coalesce(sum(amount), 0) from sc.orders where state = 'ok'), 'sold', (select count(*) from sc.orders where state = 'ok'),
    'trash', (select count(*) from sc.trash), 'log', (select coalesce(jsonb_agg(jsonb_build_object('at', at, 'what', what) order by id desc), '[]') from (select * from sc.log order by id desc limit 40) l)) from sc.settings s);
end $$;

create function public.sc_admin_do(p_do text, p_id text default null, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare o sc.orders; pg sc.pages; v_from timestamptz; v_to timestamptz;
begin
  if not guard.is_admin() then raise exception 'not allowed'; end if;
  if p_do in ('order_ok', 'order_no') then
    select * into o from sc.orders where id = p_id::bigint and state = 'wait' for update;
    if not found then return '{"error":"done"}'; end if;
    select * into pg from sc.pages where id = o.page for update;
    if p_do = 'order_ok' then
      if pg.id is null then return '{"error":"gone"}'; end if;
      if o.more then update sc.pages set end_at = greatest(end_at, now()) + make_interval(days => o.days) where id = pg.id;
      else
        if o.plan = 'week' then v_from := greatest(now(), sc.week_from(now())); v_to := sc.week_from(now()) + interval '9 days';
        else v_from := greatest(now(), coalesce(pg.want_at, now())); v_to := v_from + make_interval(days => o.days); end if;
        update sc.pages set state = 'live', start_at = v_from, end_at = v_to where id = pg.id;
      end if;
      update sc.orders set state = 'ok', done_at = now() where id = o.id;
      perform sc.say('Approved ₹' || o.amount || ' for /' || o.slug);
    else
      update sc.orders set state = 'no', why = left(coalesce(p->>'why', ''), 200), done_at = now() where id = o.id;
      if not o.more then update sc.pages set state = 'draft', slug = null, edited_at = now() where id = pg.id; end if;
      perform sc.say('Refused ₹' || o.amount || ' for /' || o.slug);
    end if;
  elsif p_do = 'block' then update sc.pages set state = 'blocked' where id = p_id::uuid and state = 'live' returning * into pg; perform sc.say('Blocked /' || coalesce(pg.slug, '?'));
  elsif p_do = 'unblock' then update sc.pages set state = 'live' where id = p_id::uuid and state = 'blocked' returning * into pg; perform sc.say('Unblocked /' || coalesce(pg.slug, '?'));
  elsif p_do = 'delete' then
    delete from sc.pages where id = p_id::uuid returning * into pg; perform sc.say('Deleted a page (' || coalesce(pg.design, '?') || ')');
  elsif p_do = 'see' then -- a look at a page before it goes live; the private letter is left out
    select * into pg from sc.pages where id = p_id::uuid; if not found then return '{"error":"gone"}'; end if;
    return jsonb_build_object('design', pg.design, 'data', sc.view(pg, null, false)->'data');
  elsif p_do = 'days' then
    if (p->>'n')::int not between 1 and 60 then return '{"error":"bad"}'; end if;
    update sc.pages set end_at = greatest(end_at, now()) + make_interval(days => (p->>'n')::int) where id = p_id::uuid and state = 'live' returning * into pg; perform sc.say('Gave ' || (p->>'n') || ' free days to /' || coalesce(pg.slug, '?'));
  elsif p_do = 'plans' then
    if exists (select 1 from jsonb_each_text(p) x where x.value !~ '^\d{1,5}$') then return '{"error":"bad"}'; end if;
    update sc.plans pl set price = x.value::int from jsonb_each_text(p) x where pl.id = x.key; perform sc.say('Changed the prices');
  elsif p_do = 'design' then
    if length(btrim(coalesce(p->>'name', ''))) not between 2 and 40 or length(btrim(coalesce(p->>'line', ''))) not between 2 and 140 then return '{"error":"bad"}'; end if;
    update sc.designs set name = btrim(p->>'name'), line = btrim(p->>'line'), badge = left(btrim(coalesce(p->>'badge', '')), 16), live = (p->>'live')::boolean, ord = coalesce((p->>'ord')::int, ord) where id = p_id; perform sc.say('Changed the design ' || p_id);
  elsif p_do = 'settings' then
    if coalesce(p->>'upi', '') <> '' and p->>'upi' !~ '^[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}$' then return '{"error":"upi"}'; end if;
    update sc.settings set upi = coalesce(p->>'upi', upi), payee = left(coalesce(p->>'payee', payee), 40), contact = left(coalesce(p->>'contact', contact), 60), hours = left(coalesce(p->>'hours', hours), 120), notice = left(coalesce(p->>'notice', notice), 140), paused = coalesce((p->>'paused')::boolean, paused);
    perform sc.say('Changed the settings');
  elsif p_do = 'password' then -- a customer forgot the password: the owner sends them a new one
    if lower(p_id) = 'sachi26698@gmail.com' then return '{"error":"bad"}'; end if;
    declare v text := 'smile-' || encode(extensions.gen_random_bytes(5), 'hex'); v_id uuid;
    begin
      update auth.users set encrypted_password = extensions.crypt(v, extensions.gen_salt('bf', 10)) where lower(email) = lower(btrim(p_id)) returning id into v_id;
      if v_id is null then return '{"error":"none"}'; end if;
      delete from auth.sessions where user_id = v_id; perform sc.say('Made a new password for a customer');
      return jsonb_build_object('ok', true, 'password', v);
    end;
  elsif p_do = 'report_done' then delete from sc.reports where id = p_id::bigint;
  else return '{"error":"bad"}'; end if;
  return '{"ok":true}';
end $$;

-- ---------- clean-up: when the time is over, everything goes ----------
create function sc.sweep() returns int language plpgsql security definer set search_path = '' as $$
declare n int; m int;
begin
  -- rented time over (a page with an extension payment still being checked waits up to 3 days)
  with d as (delete from sc.pages p where p.end_at < now() and (p.end_at < now() - interval '3 days' or not exists (select 1 from sc.orders o where o.page = p.id and o.state = 'wait')) returning 1) select count(*) into n from d;
  -- drafts nobody paid for or touched for 7 days
  with d as (delete from sc.pages p where p.state = 'draft' and p.edited_at < now() - interval '7 days' returning 1) select count(*) into m from d;
  if n + m > 0 then perform sc.say('Cleaned up: ' || n || ' ended pages, ' || m || ' old drafts'); end if;
  -- logins without a page that nobody has used for 30 days
  delete from auth.users u where u.email <> 'sachi26698@gmail.com' and u.created_at < now() - interval '30 days' and coalesce(u.last_sign_in_at, u.created_at) < now() - interval '30 days'
    and not exists (select 1 from sc.pages p where p.owner = u.id) and not exists (select 1 from auth.sessions s where s.user_id = u.id and coalesce(s.refreshed_at, s.created_at) > now() - interval '30 days');
  delete from sc.log where at < now() - interval '90 days';
  return (select count(*) from sc.trash);
end $$;
create function public.sc_trash(p_done uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_done is not null then delete from sc.trash where page = p_done; end if;
  return (select coalesce(jsonb_agg(page), '[]') from (select page from sc.trash order by at limit 50) x);
end $$;

revoke execute on all functions in schema sc from public, anon, authenticated;
revoke execute on function public.sc_me, public.sc_new, public.sc_get, public.sc_save, public.sc_slug, public.sc_pay, public.sc_note, public.sc_del, public.sc_leave, public.sc_admin, public.sc_admin_do, public.sc_trash from public, anon;
revoke execute on function public.sc_trash from authenticated;
grant execute on function public.sc_home, public.sc_page, public.sc_her, public.sc_act to anon, authenticated;
grant execute on function public.sc_me, public.sc_new, public.sc_get, public.sc_save, public.sc_slug, public.sc_pay, public.sc_note, public.sc_del, public.sc_leave, public.sc_admin, public.sc_admin_do to authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.sc_trash to service_role; end if; end $$;
