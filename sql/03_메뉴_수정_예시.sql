-- =========================================================
-- 3단계: 메뉴 바꾸기 예시 모음
-- ---------------------------------------------------------
-- 필요한 부분만 골라서 복사 → SQL Editor에 붙여넣고 [Run]
-- 바꾼 뒤 사이트를 새로고침하면 바로 반영됩니다.
-- (한 번에 전체를 실행하지 마세요!)
-- =========================================================


-- ▶ 지금 메뉴 전체 보기 -----------------------------------
select menu_key, location, sort_order, title, description, link, icon, highlight, is_visible
from public.menus
order by location desc, sort_order;


-- ▶ 메뉴 이름 바꾸기 ---------------------------------------
-- 상단 메뉴 '고객센터' → '자주 묻는 질문'
update public.menus set title = '자주 묻는 질문' where menu_key = 'top_support';


-- ▶ 홈 카드 설명 바꾸기 ------------------------------------
update public.menus set description = '방문 점검 날짜를 골라요' where menu_key = 'home_reserve';


-- ▶ 메뉴 숨기기 / 다시 보이기 -------------------------------
update public.menus set is_visible = false where menu_key = 'top_products';  -- 숨기기
update public.menus set is_visible = true  where menu_key = 'top_products';  -- 다시 보이기


-- ▶ 순서 바꾸기 (숫자가 작을수록 앞) --------------------------
-- '신규 상담'을 상단 메뉴 맨 앞으로
update public.menus set sort_order = 5 where menu_key = 'top_consult';


-- ▶ 홈 카드 아이콘·강조 바꾸기 -------------------------------
-- 아이콘: calendar box doc wrench phone pin clock check send alert
update public.menus set icon = 'wrench', highlight = false where menu_key = 'home_products';


-- ▶ 새 메뉴 추가 -------------------------------------------
-- 상단 메뉴 맨 끝에 '로그인' 추가
insert into public.menus (menu_key, location, title, link, sort_order)
values ('top_login', 'top', '로그인', '#/login', 60);

-- 홈 카드에 외부 링크 추가 (예: 블로그)
insert into public.menus (menu_key, location, title, description, link, icon, sort_order)
values ('home_blog', 'home', '소식 보기', '새 소식을 알려드려요', 'https://example.com', 'send', 40);


-- ▶ 메뉴 지우기 (완전히 삭제) --------------------------------
-- 다시 쓸 수도 있다면 지우지 말고 "숨기기"를 추천합니다.
delete from public.menus where menu_key = 'home_blog';


-- ▶ 처음 상태로 되돌리기 ------------------------------------
-- 02_현재메뉴_넣기.sql 을 다시 실행하면 기본 메뉴 8개가 원래대로 돌아갑니다.
-- (직접 추가한 메뉴는 남아 있으니, 필요하면 위의 delete로 지우세요.)
