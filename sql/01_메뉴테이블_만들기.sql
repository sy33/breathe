-- =========================================================
-- 1단계: 메뉴 테이블 만들기
-- ---------------------------------------------------------
-- 사용법: Supabase 대시보드 > SQL Editor > New query
--        이 파일 내용을 전부 복사해서 붙여넣고 [Run] 클릭
-- 여러 번 실행해도 안전합니다.
-- =========================================================

create table if not exists public.menus (
  id          bigint generated always as identity primary key,
  menu_key    text    not null unique,            -- 메뉴 구분용 이름 (영문, 한 번 정하면 바꾸지 않음)
  location    text    not null
              check (location in ('top', 'home')), -- top: 상단 메뉴 / home: 홈 화면 메뉴 카드
  title       text    not null,                   -- 화면에 보이는 메뉴 이름
  description text,                               -- 홈 카드 아래 작은 설명 (상단 메뉴는 비워둠)
  link        text    not null,                   -- 누르면 이동할 주소. 예) #/reserve
  icon        text,                               -- 홈 카드 아이콘 이름 (아래 목록 참고)
  highlight   boolean not null default false,     -- 홈 카드 아이콘을 네이비로 강조할지
  sort_order  integer not null default 0,         -- 순서 (숫자가 작을수록 앞/왼쪽)
  is_visible  boolean not null default true,      -- true: 보이기 / false: 숨기기
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 아이콘으로 쓸 수 있는 이름:
--   calendar(달력) box(상자) doc(문서) wrench(공구) phone(전화)
--   pin(위치) clock(시계) check(체크) send(보내기) alert(주의)

comment on table public.menus is '사이트 메뉴 (상단 메뉴 + 홈 화면 메뉴 카드)';

create index if not exists menus_location_order_idx
  on public.menus (location, sort_order);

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

drop trigger if exists menus_set_updated_at on public.menus;
create trigger menus_set_updated_at
  before update on public.menus
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------
-- 보안 설정
--  · 사이트 방문자는 "보이기(is_visible = true)"인 메뉴를 읽기만 할 수 있음
--  · 추가/수정/삭제는 Supabase 대시보드(SQL Editor, Table Editor)에서만 가능
-- ---------------------------------------------------------
alter table public.menus enable row level security;

grant select on public.menus to anon, authenticated;

drop policy if exists "보이는 메뉴는 누구나 읽기" on public.menus;
create policy "보이는 메뉴는 누구나 읽기"
  on public.menus
  for select
  to anon, authenticated
  using (is_visible = true);
