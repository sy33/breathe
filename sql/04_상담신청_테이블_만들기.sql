-- =========================================================
-- 4단계: 신규 상담 신청 저장 테이블 만들기
-- ---------------------------------------------------------
-- 사용법: SQL Editor > New query 에 전체 붙여넣고 [Run]
-- 여러 번 실행해도 안전합니다. (01번을 먼저 실행하지 않아도 됩니다)
--
-- 보안 원칙
--  · 손님(사이트 방문자): 상담 신청을 "보내기"만 가능. 다른 사람 신청은 못 봄
--  · 관리자: admins 표에 등록된 계정으로 로그인했을 때만 보기/수정/삭제
-- =========================================================


-- ---------------------------------------------------------
-- (1) 관리자 명단
--     관리자 등록은 05번 SQL로 합니다.
-- ---------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
comment on table public.admins is '관리자 화면에서 상담 신청을 볼 수 있는 계정';

-- 관리자 명단은 사이트에서 직접 읽거나 바꿀 수 없게 잠금 (정책 없음 = 모두 차단)
alter table public.admins enable row level security;

-- 지금 로그인한 사람이 관리자인지 확인하는 함수
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;


-- ---------------------------------------------------------
-- (2) 상담 신청 표
-- ---------------------------------------------------------
create table if not exists public.consults (
  id          bigint generated always as identity primary key,
  name        text    not null check (char_length(name) between 1 and 30),       -- 이름
  phone       text    not null check (phone ~ '^[0-9]{10,11}$'),                 -- 연락처 (숫자만)
  region      text    not null check (char_length(region) between 1 and 20),     -- 설치 지역
  call_time   text    not null check (char_length(call_time) between 1 and 20),  -- 통화하기 편한 시간
  has_rx      text    not null check (char_length(has_rx) between 1 and 20),     -- 처방전 여부
  agreed      boolean not null check (agreed = true),                            -- 개인정보 동의
  status      text    not null default '대기'
              check (status in ('대기', '통화완료', '서류안내', '설치예정', '설치완료', '보류')),
  admin_memo  text    check (char_length(admin_memo) <= 500),                    -- 관리자 메모
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.consults is '홈페이지 신규 상담 신청';

create index if not exists consults_created_idx on public.consults (created_at desc);
create index if not exists consults_status_idx  on public.consults (status);

-- 수정할 때마다 updated_at 자동 갱신
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists consults_set_updated_at on public.consults;
create trigger consults_set_updated_at
  before update on public.consults
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------
-- (3) 보안 정책
-- ---------------------------------------------------------
alter table public.consults enable row level security;

grant insert                 on public.consults to anon, authenticated;
grant select, update, delete on public.consults to authenticated;

-- 누구나 "새 신청 보내기"만 가능 (상태는 반드시 '대기', 메모는 비움)
drop policy if exists "누구나 상담 신청 보내기" on public.consults;
create policy "누구나 상담 신청 보내기"
  on public.consults for insert
  to anon, authenticated
  with check (status = '대기' and admin_memo is null);

-- 관리자만 보기
drop policy if exists "관리자만 상담 신청 보기" on public.consults;
create policy "관리자만 상담 신청 보기"
  on public.consults for select
  to authenticated
  using ((select public.is_admin()));

-- 관리자만 수정 (상태, 메모)
drop policy if exists "관리자만 상담 신청 수정" on public.consults;
create policy "관리자만 상담 신청 수정"
  on public.consults for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 관리자만 삭제
drop policy if exists "관리자만 상담 신청 삭제" on public.consults;
create policy "관리자만 상담 신청 삭제"
  on public.consults for delete
  to authenticated
  using ((select public.is_admin()));
