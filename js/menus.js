/* =========================================================
   메뉴 관리 (Supabase의 menus 테이블에서 불러오기)
   ---------------------------------------------------------
   · 상단 메뉴(location = 'top')와 홈 메뉴 카드(location = 'home')를 그림
   · Supabase 연결 정보가 없거나 불러오기에 실패하면 아래 기본 메뉴 사용
   · 마지막으로 불러온 메뉴는 브라우저에 저장해 두어 다음 방문 때 바로 보여줌
   ========================================================= */

// 기본 메뉴 = sql/02_현재메뉴_넣기.sql 과 같은 내용
const DEFAULT_MENUS = [
  { menu_key: 'top_reserve',   location: 'top',  title: '점검 예약', link: '#/reserve',  sort_order: 10 },
  { menu_key: 'top_products',  location: 'top',  title: '제품 소개', link: '#/products', sort_order: 20 },
  { menu_key: 'top_consult',   location: 'top',  title: '신규 상담', link: '#/consult',  sort_order: 30 },
  { menu_key: 'top_support',   location: 'top',  title: '고객센터',  link: '#/support',  sort_order: 40 },
  { menu_key: 'top_mypage',    location: 'top',  title: '내 정보',   link: '#/mypage',   sort_order: 50 },
  { menu_key: 'home_reserve',  location: 'home', title: '점검 예약', description: '정기 점검 날짜를 정해요',         link: '#/reserve',  icon: 'calendar', highlight: true,  sort_order: 10 },
  { menu_key: 'home_products', location: 'home', title: '제품 소개', description: '렌탈하는 산소발생기를 살펴봐요', link: '#/products', icon: 'box',      highlight: false, sort_order: 20 },
  { menu_key: 'home_consult',  location: 'home', title: '신규 상담', description: '산소발생기를 처음 빌리려면',     link: '#/consult',  icon: 'doc',      highlight: true,  sort_order: 30 },
];
const MENU_CACHE_KEY = 'o2care_menus_v1';

const Menus = {
  list: DEFAULT_MENUS,
  source: 'default',   // default | cache | supabase

  of(location) {
    return this.list
      .filter(m => m.location === location && m.is_visible !== false)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  },

  init() {
    try {
      const cached = JSON.parse(localStorage.getItem(MENU_CACHE_KEY));
      if (Array.isArray(cached) && cached.length) { this.list = cached; this.source = 'cache'; }
    } catch (e) { /* 무시 */ }
  },

  async load() {
    if (!sb) return;
    try {
      const { data, error } = await sb
        .from('menus')
        .select('menu_key, location, title, description, link, icon, highlight, sort_order, is_visible')
        .order('sort_order');
      if (error) throw error;
      if (!data || !data.length) { console.warn('[메뉴] menus 테이블이 비어 있어 기본 메뉴를 사용합니다. (02번 SQL 실행 필요)'); return; }
      this.list = data; this.source = 'supabase';
      localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(data));
      render();
    } catch (e) {
      console.warn('[메뉴] Supabase에서 메뉴를 불러오지 못해 기본 메뉴를 사용합니다:', e.message || e);
    }
  },
};
Menus.init();

// 안전한 주소만 허용 (사이트 안 화면, 웹 주소, 전화)
function menuLink(link) {
  const l = String(link || '').trim();
  return /^(#\/|https?:\/\/|tel:)/.test(l) ? l : '#/';
}
// #/reserve → reserve (현재 화면 표시용)
function menuNavKey(link) {
  const m = String(link || '').match(/^#\/([^/?]*)/);
  return m ? m[1] : '';
}
function menuTarget(link) { return /^https?:\/\//.test(link) ? ' target="_blank" rel="noopener"' : ''; }

// 로그인했을 때만 보이는 메뉴 (#/mypage = 내 정보)
const LOGIN_ONLY_NAV = ['mypage'];

/* 상단 메뉴 그리기 */
function renderTopnav() {
  const nav = document.getElementById('topnav');
  if (!nav) return;
  const loggedIn = !!Session.phone();
  nav.innerHTML = Menus.of('top')
    .filter(m => loggedIn || !LOGIN_ONLY_NAV.includes(menuNavKey(menuLink(m.link))))
    .map(m => {
    const link = menuLink(m.link);
    return `<a href="${esc(link)}" data-nav="${esc(menuNavKey(link))}"${menuTarget(link)}>${esc(m.title)}</a>`;
  }).join('')
  // 로그인하지 않았을 때만 맨 끝에 '로그인' 표시
  + (loggedIn ? '' : `<a href="#/login" data-nav="login">로그인</a>`);
}

/* 홈 "무엇을 도와드릴까요?" 메뉴 카드 그리기 */
function homeMenuHTML() {
  return Menus.of('home').map(m => {
    const link = menuLink(m.link);
    const icon = ICON[m.icon] ? m.icon : 'chev';
    return `<a class="big-btn${m.highlight ? ' primary' : ''}" href="${esc(link)}"${menuTarget(link)}>
        <span class="ico">${ic(icon)}</span>
        <span class="txt"><strong>${esc(m.title)}</strong>${m.description ? `<span class="desc">${esc(m.description)}</span>` : ''}</span>
        <span class="go">${ic('chev')}</span>
      </a>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => Menus.load());
