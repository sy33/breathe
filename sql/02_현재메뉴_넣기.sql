-- =========================================================
-- 2단계: 지금 사이트에 있는 메뉴를 그대로 넣기
-- ---------------------------------------------------------
-- 사용법: 01번 파일을 먼저 실행한 뒤,
--        SQL Editor > New query 에 이 파일 내용을 붙여넣고 [Run]
-- 여러 번 실행해도 중복되지 않고, 아래 내용으로 다시 맞춰집니다.
-- =========================================================

insert into public.menus
  (menu_key,        location, title,       description,                      link,         icon,       highlight, sort_order, is_visible)
values
  -- 상단 메뉴 (PC: 화면 위 메뉴 줄 / 휴대폰: [메뉴] 버튼을 누르면 펼쳐짐)
  ('top_reserve',   'top',    '점검 예약', null,                             '#/reserve',  null,       false,     10,         true),
  ('top_products',  'top',    '제품 소개', null,                             '#/products', null,       false,     20,         true),
  ('top_consult',   'top',    '신규 상담', null,                             '#/consult',  null,       false,     30,         true),
  ('top_support',   'top',    '고객센터',  null,                             '#/support',  null,       false,     40,         true),
  ('top_mypage',    'top',    '내 정보',   null,                             '#/mypage',   null,       false,     50,         true),

  -- 홈 화면 "무엇을 도와드릴까요?" 메뉴 카드
  ('home_reserve',  'home',   '점검 예약', '정기 점검 날짜를 정해요',         '#/reserve',  'calendar', true,      10,         true),
  ('home_products', 'home',   '제품 소개', '렌탈하는 산소발생기를 살펴봐요', '#/products', 'box',      false,     20,         true),
  ('home_consult',  'home',   '신규 상담', '산소발생기를 처음 빌리려면',     '#/consult',  'doc',      true,      30,         true)
on conflict (menu_key) do update set
  location    = excluded.location,
  title       = excluded.title,
  description = excluded.description,
  link        = excluded.link,
  icon        = excluded.icon,
  highlight   = excluded.highlight,
  sort_order  = excluded.sort_order,
  is_visible  = excluded.is_visible;

-- 잘 들어갔는지 확인
select location, sort_order, title, description, link, icon, highlight, is_visible
from public.menus
order by location desc, sort_order;
