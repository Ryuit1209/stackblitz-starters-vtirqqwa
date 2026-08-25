-- Tidy Drawer V8.3: private two-person family league.
-- Anonymous Supabase Auth users still use the authenticated Postgres role.

create extension if not exists pgcrypto;

create table if not exists public.tidy_family_leagues (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  league_state jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.tidy_family_members (
  league_id uuid not null references public.tidy_family_leagues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 12),
  role text not null check (role in ('host', 'family')),
  score integer not null default 0 check (score between 0 and 1500),
  score_reached_at bigint not null,
  level_stars jsonb not null default '{}'::jsonb,
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);

create index if not exists tidy_family_members_user_idx
  on public.tidy_family_members(user_id);

alter table public.tidy_family_leagues enable row level security;
alter table public.tidy_family_members enable row level security;

-- No direct table policy is intentional. All access goes through the guarded RPCs below.
revoke all on public.tidy_family_leagues from anon, authenticated;
revoke all on public.tidy_family_members from anon, authenticated;

create or replace function public.tidy_family_payload(
  p_league_id uuid,
  p_user_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not exists (
    select 1 from public.tidy_family_members
    where league_id = p_league_id and user_id = p_user_id
  ) then
    raise exception '이 가족 리그의 참가자가 아니에요.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'id', league.id,
    'code', league.code,
    'ownerId', league.owner_id,
    'createdAt', league.created_at,
    'expiresAt', league.expires_at,
    'leagueState', league.league_state,
    'members', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'userId', member.user_id,
          'nickname', member.nickname,
          'role', member.role,
          'score', member.score,
          'scoreReachedAt', member.score_reached_at,
          'levelStars', member.level_stars,
          'joinedAt', member.joined_at
        ) order by member.joined_at
      )
      from public.tidy_family_members member
      where member.league_id = league.id
    ), '[]'::jsonb)
  ) into result
  from public.tidy_family_leagues league
  where league.id = p_league_id;

  if result is null then
    raise exception '가족 리그를 찾을 수 없어요.' using errcode = 'P0002';
  end if;
  return result;
end;
$$;

create or replace function public.tidy_family_create(
  p_nickname text,
  p_league_state jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  player_id uuid := auth.uid();
  clean_name text := left(trim(p_nickname), 12);
  room_id uuid;
  invite_code text;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  start_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  end_ms bigint := start_ms + 86400000;
  normalized_state jsonb;
begin
  if player_id is null then
    raise exception '온라인 참가자 인증이 필요해요.' using errcode = '42501';
  end if;
  if clean_name = '' then clean_name := '정리새싹'; end if;
  if jsonb_typeof(p_league_state) <> 'object' or jsonb_typeof(p_league_state->'bots') <> 'array' then
    raise exception '리그 시작 데이터가 올바르지 않아요.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_league_state->'bots') <> 49 then
    raise exception '가족 리그에는 AI 49명 데이터가 필요해요.' using errcode = '22023';
  end if;

  normalized_state := p_league_state || jsonb_build_object(
    'seasonId', 'family_' || replace(gen_random_uuid()::text, '-', ''),
    'seasonStartTime', start_ms,
    'seasonEndTime', end_ms,
    'userScore', 0,
    'userScoreReachedAt', start_ms,
    'seasonLevelStars', '{}'::jsonb,
    'pendingResult', null,
    'lastProcessedSeasonId', null
  );

  for attempt in 1..12 loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::integer, 1), '')
      into invite_code
      from generate_series(1, 6);
    begin
      insert into public.tidy_family_leagues (
        code, owner_id, league_state, expires_at
      ) values (
        invite_code, player_id, normalized_state, to_timestamp(end_ms / 1000.0)
      ) returning id into room_id;
      exit;
    exception when unique_violation then
      room_id := null;
    end;
  end loop;

  if room_id is null then
    raise exception '초대 코드를 만들지 못했어요. 다시 시도해주세요.';
  end if;

  insert into public.tidy_family_members (
    league_id, user_id, nickname, role, score_reached_at
  ) values (
    room_id, player_id, clean_name, 'host', start_ms
  );

  return public.tidy_family_payload(room_id, player_id);
end;
$$;

create or replace function public.tidy_family_join(
  p_code text,
  p_nickname text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  player_id uuid := auth.uid();
  clean_code text := upper(trim(p_code));
  clean_name text := left(trim(p_nickname), 12);
  room public.tidy_family_leagues%rowtype;
  member_count integer;
  reached_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
begin
  if player_id is null then
    raise exception '온라인 참가자 인증이 필요해요.' using errcode = '42501';
  end if;
  if clean_name = '' then clean_name := '정리새싹'; end if;

  select * into room
  from public.tidy_family_leagues
  where code = clean_code
  for update;

  if room.id is null then
    raise exception '초대 코드를 확인해주세요.' using errcode = 'P0002';
  end if;
  if room.expires_at <= now() then
    raise exception '이미 종료된 가족 시즌이에요.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.tidy_family_members
    where league_id = room.id and user_id = player_id
  ) then
    update public.tidy_family_members
      set nickname = clean_name
      where league_id = room.id and user_id = player_id;
    return public.tidy_family_payload(room.id, player_id);
  end if;

  select count(*) into member_count
  from public.tidy_family_members
  where league_id = room.id;
  if member_count >= 2 then
    raise exception '이 가족 리그는 이미 2명이 참가 중이에요.' using errcode = '22023';
  end if;

  insert into public.tidy_family_members (
    league_id, user_id, nickname, role, score_reached_at
  ) values (
    room.id, player_id, clean_name, 'family', reached_ms
  );

  return public.tidy_family_payload(room.id, player_id);
end;
$$;

create or replace function public.tidy_family_get(
  p_league_id uuid
) returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select public.tidy_family_payload(p_league_id, auth.uid());
$$;

create or replace function public.tidy_family_submit_stars(
  p_league_id uuid,
  p_level_id integer,
  p_stars integer,
  p_nickname text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  player_id uuid := auth.uid();
  clean_name text := left(trim(p_nickname), 12);
  previous_stars integer;
  best_stars integer;
  reached_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  room_expiry timestamptz;
begin
  if player_id is null then
    raise exception '온라인 참가자 인증이 필요해요.' using errcode = '42501';
  end if;
  if p_level_id < 1 or p_level_id > 500 or p_stars < 1 or p_stars > 3 then
    raise exception '스테이지 별 데이터가 올바르지 않아요.' using errcode = '22023';
  end if;
  if clean_name = '' then clean_name := '정리새싹'; end if;

  select expires_at into room_expiry
  from public.tidy_family_leagues
  where id = p_league_id;
  if room_expiry is null then
    raise exception '가족 리그를 찾을 수 없어요.' using errcode = 'P0002';
  end if;
  if room_expiry <= now() then
    raise exception '가족 시즌이 종료되어 점수가 마감됐어요.' using errcode = '22023';
  end if;

  select coalesce((level_stars->>p_level_id::text)::integer, 0)
    into previous_stars
    from public.tidy_family_members
    where league_id = p_league_id and user_id = player_id
    for update;
  if not found then
    raise exception '이 가족 리그의 참가자가 아니에요.' using errcode = '42501';
  end if;

  best_stars := greatest(previous_stars, p_stars);
  update public.tidy_family_members
    set nickname = clean_name,
        score = score + (best_stars - previous_stars),
        score_reached_at = case when best_stars > previous_stars then reached_ms else score_reached_at end,
        level_stars = case
          when best_stars > previous_stars
            then jsonb_set(level_stars, array[p_level_id::text], to_jsonb(best_stars), true)
          else level_stars
        end
    where league_id = p_league_id and user_id = player_id;

  return public.tidy_family_payload(p_league_id, player_id);
end;
$$;

create or replace function public.tidy_family_set_nickname(
  p_league_id uuid,
  p_nickname text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  player_id uuid := auth.uid();
  clean_name text := left(trim(p_nickname), 12);
begin
  if player_id is null then
    raise exception '온라인 참가자 인증이 필요해요.' using errcode = '42501';
  end if;
  if clean_name = '' then clean_name := '정리새싹'; end if;
  update public.tidy_family_members
    set nickname = clean_name
    where league_id = p_league_id and user_id = player_id;
  if not found then
    raise exception '이 가족 리그의 참가자가 아니에요.' using errcode = '42501';
  end if;
  return public.tidy_family_payload(p_league_id, player_id);
end;
$$;

create or replace function public.tidy_family_leave(
  p_league_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  player_id uuid := auth.uid();
  room_owner uuid;
begin
  if player_id is null then
    raise exception '온라인 참가자 인증이 필요해요.' using errcode = '42501';
  end if;
  select owner_id into room_owner
  from public.tidy_family_leagues
  where id = p_league_id;
  if room_owner is null then return true; end if;
  if not exists (
    select 1 from public.tidy_family_members
    where league_id = p_league_id and user_id = player_id
  ) then
    raise exception '이 가족 리그의 참가자가 아니에요.' using errcode = '42501';
  end if;

  if room_owner = player_id then
    delete from public.tidy_family_leagues where id = p_league_id;
  else
    delete from public.tidy_family_members
      where league_id = p_league_id and user_id = player_id;
  end if;
  return true;
end;
$$;

revoke all on function public.tidy_family_payload(uuid, uuid) from public, anon, authenticated;
revoke all on function public.tidy_family_create(text, jsonb) from public, anon;
revoke all on function public.tidy_family_join(text, text) from public, anon;
revoke all on function public.tidy_family_get(uuid) from public, anon;
revoke all on function public.tidy_family_submit_stars(uuid, integer, integer, text) from public, anon;
revoke all on function public.tidy_family_set_nickname(uuid, text) from public, anon;
revoke all on function public.tidy_family_leave(uuid) from public, anon;

grant execute on function public.tidy_family_create(text, jsonb) to authenticated;
grant execute on function public.tidy_family_join(text, text) to authenticated;
grant execute on function public.tidy_family_get(uuid) to authenticated;
grant execute on function public.tidy_family_submit_stars(uuid, integer, integer, text) to authenticated;
grant execute on function public.tidy_family_set_nickname(uuid, text) to authenticated;
grant execute on function public.tidy_family_leave(uuid) to authenticated;
