-- =========================================================
-- 5단계: 관리자 계정 등록
-- ---------------------------------------------------------
-- 먼저 Supabase에서 관리자 로그인 계정을 만드세요 (SQL 아님):
--   왼쪽 메뉴 Authentication > Users > [Add user] > [Create new user]
--   - Email: 관리자 이메일
--   - Password: 비밀번호
--   - "Auto Confirm User" 체크
--
-- 그 다음 아래 '관리자이메일@example.com' 을 방금 만든 이메일로 바꾸고 [Run]
-- 관리자가 여러 명이면 이메일만 바꿔서 여러 번 실행하세요.
-- =========================================================

insert into public.admins (user_id)
select id from auth.users where email = '관리자이메일@example.com'
on conflict (user_id) do nothing;

-- 등록된 관리자 확인 (이메일이 보이면 성공)
select u.email, a.created_at as 등록일
from public.admins a
join auth.users u on u.id = a.user_id;


-- ---------------------------------------------------------
-- 관리자에서 빼기 (필요할 때만, 이메일 바꿔서 실행)
-- ---------------------------------------------------------
-- delete from public.admins
-- where user_id = (select id from auth.users where email = '뺄이메일@example.com');
