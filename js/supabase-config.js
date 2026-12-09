/* =========================================================
   Supabase 연결 정보
   ---------------------------------------------------------
   Supabase 대시보드에서 두 값을 복사해 아래 따옴표 안에 붙여넣으세요.
   (자세한 위치는 sql/README.md 참고)

   ※ 여기에는 "Publishable key"(sb_publishable_...) 또는
     "anon public" 키만 넣으세요. 사이트 방문자에게 공개되어도 되는 키입니다.
   ※ "Secret key"(sb_secret_...)나 "service_role" 키는 절대 넣지 마세요.

   두 값이 비어 있으면 사이트는 기본 메뉴로 그대로 동작합니다.
   ========================================================= */

const SUPABASE_URL = 'https://uihznjlbtyryqegyzyoh.supabase.co';   // 예) https://abcdefghijkl.supabase.co
const SUPABASE_KEY = 'sb_publishable_VtGePXF5q5Ss2xSjJzkgXw_AK46dF_C';   // 예) sb_publishable_xxxxxxxx  또는  eyJhbGciOi...


/* ---------- 여기부터는 수정하지 마세요 ---------- */
// sb: 사이트 전체에서 함께 쓰는 Supabase 연결 (설정이 없으면 null → 시제품 모드)
const sb = (SUPABASE_URL && SUPABASE_KEY && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;
if (SUPABASE_URL && SUPABASE_KEY && !window.supabase) {
  console.warn('[Supabase] 연결 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
}
