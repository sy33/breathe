-- =========================================================
-- 6단계: 고객 데이터 · 점검 예약 · 예약 설정 저장
-- ---------------------------------------------------------
-- 사용법: SQL Editor > New query 에 전체 붙여넣고 [Run]
-- ※ 04번(상담 신청 표 + 관리자 명단)을 먼저 실행해야 합니다.
-- 여러 번 실행해도 안전합니다. (이미 넣은 고객·예약은 지워지지 않아요)
--
-- 보안 원칙
--  · 관리자(admins 명단에 있는 계정): 고객·예약을 모두 보기/추가/수정/삭제
--  · 고객(사이트 방문자): 표를 직접 읽을 수 없음.
--      "휴대폰 번호 + 환자 이름"이 맞을 때만 아래 함수로
--      본인(또는 보호자로 연결된 환자)의 정보·예약만 보고, 예약/변경/취소 가능
--  · 예약 설정(권역 요일, 시간대 인원 등)은 누구나 읽기만 가능
-- =========================================================


-- ---------------------------------------------------------
-- (1) 예약 설정 (한 줄짜리 표)
-- ---------------------------------------------------------
create table if not exists public.app_settings (
  id               int primary key default 1 check (id = 1),
  region_days      jsonb not null default '{"대구": 1, "경북 북부": 2, "경북 남부": 3, "부산": 4, "경남": 5}',
  cap_am           int not null default 3  check (cap_am between 0 and 50),   -- 오전 최대 예약
  cap_pm           int not null default 3  check (cap_pm between 0 and 50),   -- 오후 최대 예약
  cycle_months     int not null default 3  check (cycle_months between 1 and 12),
  book_ahead_days  int not null default 60 check (book_ahead_days between 7 and 180),
  updated_at       timestamptz not null default now()
);
comment on table public.app_settings is '예약 설정 (권역별 방문 요일, 시간대별 인원, 점검 주기)';
insert into public.app_settings (id) values (1) on conflict (id) do nothing;


-- ---------------------------------------------------------
-- (2) 고객 표
-- ---------------------------------------------------------
create table if not exists public.customers (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 30),          -- 환자 이름
  phone            text not null unique check (phone ~ '^[0-9]{10,11}$'),             -- 휴대폰 (숫자만)
  address          text not null check (char_length(address) between 1 and 200),
  region           text not null default ''
                   check (region in ('', '대구', '경북 북부', '경북 남부', '부산', '경남')),
  install_date     date,                                                               -- 설치일
  last_inspection  date,                                                               -- 마지막 점검일
  history          date[] not null default '{}',                                       -- 지난 점검일들
  guardian_name    text not null default '' check (char_length(guardian_name) <= 30),
  guardian_phone   text not null default ''
                   check (guardian_phone = '' or guardian_phone ~ '^[0-9]{10,11}$'),
  model            text not null default '' check (char_length(model) <= 50),
  serial           text not null default '' check (char_length(serial) <= 50),
  rx_expiry        date,                                                               -- 처방전 만료일
  note             text not null default '' check (char_length(note) <= 500),          -- 특이사항 (관리자만)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
comment on table public.customers is '렌탈 고객 (환자)';
create index if not exists customers_guardian_phone_idx on public.customers (guardian_phone);


-- ---------------------------------------------------------
-- (3) 점검 예약 표
-- ---------------------------------------------------------
create table if not exists public.reservations (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid not null references public.customers (id) on delete cascade,
  visit_date     date not null,                                                  -- 방문일
  slot           text not null check (slot in ('am', 'pm')),                     -- 오전/오후
  contact_phone  text not null check (contact_phone ~ '^[0-9]{10,11}$'),         -- 당일 연락처
  status         text not null default '예약' check (status in ('예약', '완료', '취소')),
  visit_time     text not null default '' check (char_length(visit_time) <= 20), -- 전날 안내한 시간
  booked_by      text not null default '' check (char_length(booked_by) <= 20),  -- 예약한 번호
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.reservations is '정기 점검 예약';
create index if not exists reservations_date_idx     on public.reservations (visit_date, slot);
create index if not exists reservations_customer_idx on public.reservations (customer_id);


-- 수정할 때마다 updated_at 자동 갱신 (함수는 04번에서 만든 것)
drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();
drop trigger if exists customers_set_updated_at on public.customers;
create trigger customers_set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();
drop trigger if exists reservations_set_updated_at on public.reservations;
create trigger reservations_set_updated_at before update on public.reservations
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------
-- (4) 보안 정책
-- ---------------------------------------------------------
alter table public.app_settings enable row level security;
alter table public.customers    enable row level security;
alter table public.reservations enable row level security;

-- 방문자(anon)는 고객·예약 표에 직접 손댈 수 없음
revoke all on public.customers    from anon;
revoke all on public.reservations from anon;
revoke all on public.app_settings from anon;
grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;
grant select, insert, update, delete on public.customers    to authenticated;
grant select, insert, update, delete on public.reservations to authenticated;

drop policy if exists "누구나 예약 설정 보기" on public.app_settings;
create policy "누구나 예약 설정 보기" on public.app_settings
  for select to anon, authenticated using (true);

drop policy if exists "관리자만 예약 설정 수정" on public.app_settings;
create policy "관리자만 예약 설정 수정" on public.app_settings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "관리자만 고객 관리" on public.customers;
create policy "관리자만 고객 관리" on public.customers
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "관리자만 예약 관리" on public.reservations;
create policy "관리자만 예약 관리" on public.reservations
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));


-- ---------------------------------------------------------
-- (5) 고객용 함수
--     "휴대폰 번호 + 환자 이름"이 맞는지 확인한 뒤에만 동작해요.
--     환자 본인: 본인 번호 + 본인 이름
--     보호자:   보호자 번호 + 연결된 환자 이름 (그 번호에 연결된 환자를 모두 볼 수 있어요)
-- ---------------------------------------------------------

-- 서울 기준 오늘 날짜
create or replace function public.kst_today()
returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Seoul')::date $$;

-- 번호+이름이 맞으면 그 번호로 볼 수 있는 고객 id 목록 (내부용, 사이트에서 직접 호출 불가)
create or replace function public.cust_ids(p_phone text, p_name text)
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select c.id
  from public.customers c
  where (c.phone = p_phone or c.guardian_phone = p_phone)
    and p_phone ~ '^[0-9]{10,11}$'
    and exists (
      select 1 from public.customers m
      where (m.phone = p_phone or m.guardian_phone = p_phone)
        and replace(m.name, ' ', '') = replace(coalesce(p_name, ''), ' ', '')
    );
$$;
revoke all on function public.cust_ids(text, text) from public, anon, authenticated;

-- 로그인: 내 환자 정보 + 예약 내역 (번호/이름이 틀리면 null)
create or replace function public.cust_data(p_phone text, p_name text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with ids as (select public.cust_ids(p_phone, p_name) as id)
  select case when not exists (select 1 from ids) then null else jsonb_build_object(
    'customers', coalesce((select jsonb_agg(to_jsonb(c) - 'note') from public.customers c where c.id in (select id from ids)), '[]'::jsonb),
    'reservations', coalesce((select jsonb_agg(to_jsonb(r)) from public.reservations r where r.customer_id in (select id from ids)), '[]'::jsonb)
  ) end;
$$;

-- 날짜·시간대별 예약 건수 (마감 표시용, 개인정보 없음)
create or replace function public.slot_counts()
returns table (d date, s text, n int)
language sql stable security definer set search_path = ''
as $$
  select r.visit_date, r.slot, count(*)::int
  from public.reservations r
  where r.status = '예약' and r.visit_date >= public.kst_today()
  group by r.visit_date, r.slot;
$$;

-- 예약하기 / 날짜 바꾸기 (p_edit_id 가 있으면 변경)
create or replace function public.cust_reserve(
  p_phone text, p_name text, p_customer_id uuid,
  p_date date, p_slot text, p_contact text, p_edit_id uuid default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_today date := public.kst_today();
  v_set   public.app_settings;
  v_c     public.customers;
  v_r     public.reservations;
  v_day   text;
  v_cap   int;
  v_cnt   int;
begin
  if not exists (select 1 from public.cust_ids(p_phone, p_name) as x(id) where x.id = p_customer_id) then
    raise exception '본인 확인이 필요해요. 다시 로그인해 주세요';
  end if;
  if p_slot is null or p_slot not in ('am', 'pm') then raise exception '시간대를 확인해 주세요'; end if;
  if p_contact is null or p_contact !~ '^[0-9]{10,11}$' then raise exception '연락처를 다시 확인해 주세요'; end if;

  select * into v_set from public.app_settings where id = 1;
  select * into v_c   from public.customers   where id = p_customer_id;

  if p_date is null or p_date < v_today + 2 or p_date > v_today + v_set.book_ahead_days then
    raise exception '예약할 수 없는 날짜예요';
  end if;
  v_day := v_set.region_days ->> v_c.region;
  if v_day is null or v_day !~ '^[0-6]$' then
    raise exception '주소 지역 확인이 필요해요. 전화로 예약해 주세요';
  end if;
  if extract(dow from p_date)::int <> v_day::int then
    raise exception '방문 요일이 아니에요';
  end if;

  -- 같은 날짜·시간대 동시 예약 줄 세우기 (정원 초과 방지)
  perform pg_advisory_xact_lock(hashtext(p_date::text || p_slot));
  v_cap := case p_slot when 'am' then v_set.cap_am else v_set.cap_pm end;
  select count(*) into v_cnt from public.reservations
   where visit_date = p_date and slot = p_slot and status = '예약' and id is distinct from p_edit_id;
  if v_cnt >= v_cap then raise exception '방금 마감됐어요. 다른 시간을 골라 주세요'; end if;

  if p_edit_id is not null then
    select * into v_r from public.reservations
     where id = p_edit_id and customer_id = p_customer_id and status = '예약' for update;
    if not found then raise exception '예약을 찾을 수 없어요'; end if;
    if v_r.visit_date < v_today + 2 then raise exception '방문 전날부터는 전화로 바꿔 주세요'; end if;
    update public.reservations
       set visit_date = p_date, slot = p_slot, contact_phone = p_contact, visit_time = ''
     where id = p_edit_id
     returning * into v_r;
  else
    if exists (select 1 from public.reservations
                where customer_id = p_customer_id and status = '예약' and visit_date >= v_today) then
      raise exception '이미 예약이 있어요';
    end if;
    insert into public.reservations (customer_id, visit_date, slot, contact_phone, booked_by)
    values (p_customer_id, p_date, p_slot, p_contact, p_phone)
    returning * into v_r;
  end if;
  return to_jsonb(v_r);
end;
$$;

-- 예약 취소 (방문 전날 이전까지만)
create or replace function public.cust_cancel(p_phone text, p_name text, p_res_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_r public.reservations;
begin
  select * into v_r from public.reservations
   where id = p_res_id and status = '예약'
     and customer_id in (select public.cust_ids(p_phone, p_name))
   for update;
  if not found then raise exception '예약을 찾을 수 없어요'; end if;
  if v_r.visit_date < public.kst_today() + 2 then raise exception '방문 전날부터는 전화로 취소해 주세요'; end if;
  update public.reservations set status = '취소' where id = p_res_id returning * into v_r;
  return to_jsonb(v_r);
end;
$$;

-- 보호자 등록/변경/해제 (환자 본인 번호로 로그인했을 때만)
create or replace function public.cust_set_guardian(
  p_phone text, p_name text, p_customer_id uuid, p_g_name text, p_g_phone text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_c public.customers;
begin
  select * into v_c from public.customers
   where id = p_customer_id and phone = p_phone
     and replace(name, ' ', '') = replace(coalesce(p_name, ''), ' ', '');
  if not found then raise exception '환자 본인 번호로 로그인해야 바꿀 수 있어요'; end if;
  if coalesce(p_g_phone, '') <> '' and p_g_phone !~ '^[0-9]{10,11}$' then raise exception '휴대폰 번호를 확인해 주세요'; end if;
  if p_g_phone = v_c.phone then raise exception '본인 번호와 다른 번호를 넣어 주세요'; end if;
  update public.customers
     set guardian_name = left(coalesce(trim(p_g_name), ''), 30), guardian_phone = coalesce(p_g_phone, '')
   where id = p_customer_id
   returning * into v_c;
  return to_jsonb(v_c) - 'note';
end;
$$;

-- 사이트(방문자·로그인 사용자)가 호출할 수 있는 함수만 열기
revoke all on function public.cust_data(text, text) from public;
revoke all on function public.slot_counts() from public;
revoke all on function public.cust_reserve(text, text, uuid, date, text, text, uuid) from public;
revoke all on function public.cust_cancel(text, text, uuid) from public;
revoke all on function public.cust_set_guardian(text, text, uuid, text, text) from public;
grant execute on function public.cust_data(text, text) to anon, authenticated;
grant execute on function public.slot_counts() to anon, authenticated;
grant execute on function public.cust_reserve(text, text, uuid, date, text, text, uuid) to anon, authenticated;
grant execute on function public.cust_cancel(text, text, uuid) to anon, authenticated;
grant execute on function public.cust_set_guardian(text, text, uuid, text, text) to anon, authenticated;
