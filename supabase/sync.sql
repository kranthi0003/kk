-- Syncing for the Gold (#/gold) and Bitcoin (#/bitcoin) pages.
-- Paste all of this into Supabase's SQL Editor and press Run. Running it again is safe and keeps what's saved.
--
-- The browser encrypts everything before it gets here, and the code that opens it is never sent.
-- The site's Supabase key is public, so anyone can call these four functions. Without the code they can't
-- find a record, and the limits in kk_sync_save stop them from filling the database.

create schema if not exists kk_sync;

-- One row for every save. The newest row of a record is its current copy.
create table if not exists kk_sync.versions (
  record   bytea       not null, -- a hash of the record's id, so nobody can use what's stored here to write to it
  version  bigint      generated always as identity,
  saved_at timestamptz not null default now(),
  size     integer     not null,
  body     text,                 -- the encrypted records, or null once the copy is deleted
  primary key (record, version)
);

alter table kk_sync.versions enable row level security;
revoke all on schema kk_sync from public, anon, authenticated, service_role;
revoke all on kk_sync.versions from public, anon, authenticated, service_role;

-- The current copy, or null if there isn't one. A device sends the version it has, and gets no body if that's still current.
create or replace function public.kk_sync_load(p_id text, p_have bigint default 0)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select case when v.body is not null then json_build_object(
    'version', v.version,
    'saved', floor(extract(epoch from v.saved_at) * 1000),
    'body', case when v.version is distinct from p_have then v.body end
  ) end
  from kk_sync.versions v
  where v.record = sha256(convert_to(p_id, 'UTF8'))
  order by v.version desc
  limit 1
$$;

-- Every copy that's kept, newest first, so a bad sync can be put right.
create or replace function public.kk_sync_earlier(p_id text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(json_build_object(
    'version', v.version,
    'saved', floor(extract(epoch from v.saved_at) * 1000),
    'body', v.body
  ) order by v.version desc), '[]')
  from kk_sync.versions v
  where v.record = sha256(convert_to(p_id, 'UTF8')) and v.body is not null
$$;

-- Saves a new copy. p_base is the version it was built on (0 for a new record), and a newer one is never overwritten.
create or replace function public.kk_sync_save(p_id text, p_base bigint, p_body text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec    bytea;
  newest kk_sync.versions;
  made   kk_sync.versions;
begin
  if octet_length(p_body) > 150000 then
    return json_build_object('ok', false, 'why', 'big');
  end if;
  if p_base is null or coalesce(p_id !~ '^[0-9a-f]{64}$', true) or coalesce(p_body !~ '^[A-Za-z0-9_-]+$', true) then
    return json_build_object('ok', false, 'why', 'invalid');
  end if;
  rec := sha256(convert_to(p_id, 'UTF8'));

  -- One save at a time, so two devices can't both build on the same version and nobody can race past the limits.
  perform pg_advisory_xact_lock(20261229);
  select * into newest from kk_sync.versions where record = rec order by version desc limit 1;

  if newest.body is not null and newest.version <> p_base then
    return json_build_object('ok', false, 'why', 'newer', 'version', newest.version,
      'saved', floor(extract(epoch from newest.saved_at) * 1000), 'body', newest.body);
  end if;

  if newest.body is null then
    -- Deleted on another device. Only a device that asks for a new record may start one.
    if p_base <> 0 then
      return json_build_object('ok', false, 'why', 'gone');
    end if;
    -- At most 30 records. A deleted one keeps its place for a day, so saving and deleting in a loop can't fill the disk.
    with spent as (
      select version from kk_sync.versions where body is null and saved_at < now() - interval '1 day'
    )
    delete from kk_sync.versions where version in (select version from spent);
    if (select count(distinct record) from kk_sync.versions where record <> rec) >= 30 then
      return json_build_object('ok', false, 'why', 'full');
    end if;
  end if;

  -- At most 300 saves and 2.5 MB a day for each record. The device keeps its changes and tries again later.
  if (select count(*) >= 300 or coalesce(sum(size), 0) + length(p_body) > 2500000
      from kk_sync.versions where record = rec and saved_at > now() - interval '1 day') then
    return json_build_object('ok', false, 'why', 'busy');
  end if;

  insert into kk_sync.versions (record, size, body) values (rec, length(p_body), p_body) returning * into made;

  -- Keep every copy from the last day, and before that the last one of each day for 30 days that had a save, up to 3 MB.
  with days as (
    select max(version) as version from kk_sync.versions
    where record = rec and body is not null group by saved_at::date order by 1 desc limit 30
  ), kept as (
    select version, sum(size) over (order by version desc) as total from kk_sync.versions
    where record = rec and (saved_at > now() - interval '1 day' or version in (select version from days))
  )
  delete from kk_sync.versions
  where record = rec and version not in (select version from kept where total <= 3000000);

  return json_build_object('ok', true, 'version', made.version,
    'saved', floor(extract(epoch from made.saved_at) * 1000));
end
$$;

-- Deletes the current copy and every earlier one. True if there was something to delete.
create or replace function public.kk_sync_delete(p_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(20261229);
  update kk_sync.versions set body = null
  where record = sha256(convert_to(p_id, 'UTF8')) and body is not null;
  return found;
end
$$;

-- Supabase lets everyone run new functions, so take that away and give it back to the site's public key only.
revoke all on function
  public.kk_sync_load(text, bigint), public.kk_sync_earlier(text),
  public.kk_sync_save(text, bigint, text), public.kk_sync_delete(text)
  from public, anon, authenticated, service_role;
grant execute on function
  public.kk_sync_load(text, bigint), public.kk_sync_earlier(text),
  public.kk_sync_save(text, bigint, text), public.kk_sync_delete(text)
  to anon;

notify pgrst, 'reload schema';

select 'Done. Syncing is ready.' as result;
