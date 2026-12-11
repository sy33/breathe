/* =========================================================
   데이터 저장소 (시제품용: 브라우저 localStorage 사용)
   실제 운영 시에는 서버 DB + 문자 발송 API로 교체합니다.
   ========================================================= */

const APP = {
  name: '숨케어',        // 회사/서비스 이름 (변경 필요)
  phone: '1588-0000',           // 24시간 대표 전화 (변경 필요)
  phoneTel: '15880000',
  // 메인 하단 '카카오톡 상담' 박스 주소
  // 지금: 1:1 오픈채팅방. 나중에 카카오톡 채널을 만들면 'https://pf.kakao.com/_채널ID/chat' 로 바꾸세요
  // ※ 비워두면 그 자리에 '서비스 지역' 박스가 나옵니다
  kakaoChat: 'https://open.kakao.com/o/sa2hu00i',
  adminPin: '0000',             // 시제품용 관리자 비밀번호
};

const DB_KEY = 'o2care_db_v1';
const REGIONS = ['대구', '경북 북부', '경북 남부', '부산', '경남'];
const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const SLOT_LABEL = { am: '오전', pm: '오후' };
const SLOT_TIME = { am: '오전 9시 ~ 12시 사이', pm: '오후 1시 ~ 6시 사이' };
const SYMPTOMS = ['소음이 커요', '알람이 울려요', '산소가 약해요', '전원이 꺼져요', '기타'];

/* ---------- 날짜 도구 ---------- */
const D = {
  ymd(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  },
  parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
  today() { return D.ymd(new Date()); },
  addDays(s, n) { const d = D.parse(s); d.setDate(d.getDate() + n); return D.ymd(d); },
  addMonths(s, n) {
    const d = D.parse(s); const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return D.ymd(d);
  },
  diff(a, b) { return Math.round((D.parse(b) - D.parse(a)) / 86400000); }, // b - a (일)
  dow(s) { return D.parse(s).getDay(); },
  fmt(s) { if (!s) return '-'; const d = D.parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAY_NAMES[d.getDay()]})`; },
  fmtFull(s) { if (!s) return '-'; const d = D.parse(s); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`; },
  // 엑셀에서 들어오는 여러 날짜 형식 정리: 2025.3.1 / 2025/03/01 / 20250301 / 엑셀 일련번호
  normalize(v) {
    if (v === undefined || v === null || v === '') return '';
    if (typeof v === 'number' && v > 20000 && v < 80000) { // 엑셀 날짜 일련번호
      const d = new Date(Math.round((v - 25569) * 86400000));
      return D.ymd(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    }
    if (v instanceof Date) return D.ymd(v);
    const s = String(v).trim();
    let m = s.match(/^(\d{4})[.\-\/년\s]+(\d{1,2})[.\-\/월\s]+(\d{1,2})/);
    if (!m) m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (!m) return '';
    return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
  },
};

/* ---------- 기타 도구 ---------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const digits = s => String(s || '').replace(/\D/g, '');
function fmtPhone(s) {
  const n = digits(s);
  if (n.length === 11) return `${n.slice(0, 3)}-${n.slice(3, 7)}-${n.slice(7)}`;
  if (n.length === 10) return `${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}`;
  return s || '';
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// 주소로 권역 추정 (엑셀에 권역 칸이 비어 있을 때)
function guessRegion(addr) {
  const a = String(addr || '');
  if (/부산/.test(a)) return '부산';
  // '해운대구'처럼 다른 글자 뒤에 붙은 '대구'는 제외
  if (/(^|[^가-힣])대구/.test(a)) return '대구';
  if (/경남|경상남도|창원|김해|양산|진주|거제|통영|사천|밀양/.test(a)) return '경남';
  if (/안동|영주|문경|상주|예천|봉화|영양|청송|의성|울진|군위/.test(a)) return '경북 북부';
  if (/경북|경상북도|포항|경주|구미|경산|영천|김천|칠곡|성주|고령|청도|영덕|울릉/.test(a)) return '경북 남부';
  return '';
}

/* ---------- 예시 데이터 ---------- */
function seed() {
  const t = D.today();
  const customers = [
    { name: '김영수', phone: '01011111111', address: '대구 수성구 범어동 123', region: '대구', installDate: D.addDays(t, -400), lastInspection: D.addDays(t, -80), guardianName: '김민지', guardianPhone: '01099990000', model: 'OC-5000', serial: 'OC5-23-0012', rxExpiry: D.addDays(t, 150), note: '' },
    { name: '이순자', phone: '01022222222', address: '경북 경주시 황성동 45', region: '경북 남부', installDate: D.addDays(t, -700), lastInspection: D.addDays(t, -100), guardianName: '김민지', guardianPhone: '01099990000', model: 'OC-5000', serial: 'OC5-22-0441', rxExpiry: D.addDays(t, 60), note: '거동 불편, 방문 전 전화 필수' },
    { name: '박철호', phone: '01033333333', address: '부산 해운대구 우동 77', region: '부산', installDate: D.addDays(t, -200), lastInspection: D.addDays(t, -20), guardianName: '', guardianPhone: '', model: 'OC-3000', serial: 'OC3-24-0107', rxExpiry: D.addDays(t, 20), note: '' },
    { name: '최말순', phone: '01044444444', address: '경남 창원시 성산구 상남동 9', region: '경남', installDate: D.addDays(t, -300), lastInspection: D.addDays(t, -85), guardianName: '최동훈', guardianPhone: '01088887777', model: 'OC-5000', serial: 'OC5-24-0230', rxExpiry: D.addDays(t, 200), note: '' },
    { name: '정대호', phone: '01055555555', address: '경북 안동시 옥동 210', region: '경북 북부', installDate: D.addDays(t, -150), lastInspection: D.addDays(t, -60), guardianName: '', guardianPhone: '', model: 'OC-3000', serial: 'OC3-24-0311', rxExpiry: D.addDays(t, 300), note: '' },
  ].map(c => ({ id: uid(), history: [c.lastInspection], ...c }));

  return {
    settings: {
      regionDays: { '대구': 1, '경북 북부': 2, '경북 남부': 3, '부산': 4, '경남': 5 },
      capacity: { am: 3, pm: 3 },
      cycleMonths: 3,
      bookAheadDays: 60,
    },
    customers,
    reservations: [],
    faults: [],
    consults: [],
    sms: [],
  };
}

/* ---------- 저장/불러오기 ---------- */
let db;
function loadDB() {
  try { db = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { db = null; }
  if (!db || !db.settings) { db = seed(); saveDB(); }
}
// Supabase에 연결되어 있는지 (supabase-config.js 의 sb)
const usingSupabase = () => typeof sb !== 'undefined' && !!sb;
function saveDB() {
  // Supabase 연결 시 고객·예약·설정은 Supabase에만 저장 (개인정보를 이 브라우저에 남기지 않음)
  const data = usingSupabase() ? { ...db, customers: [], reservations: [] } : db;
  try { localStorage.setItem(DB_KEY, JSON.stringify(data)); }
  catch (e) { alert('저장 공간이 부족해요. 첨부 사진이 너무 많을 수 있어요.'); }
}
function resetDB() { db = seed(); saveDB(); }
loadDB();
// (Supabase 연결 전) 같은 브라우저의 다른 탭에서 예약 등이 저장되면, 열려 있는 관리자 탭도 새 내용으로 다시 그려요
window.addEventListener('storage', e => {
  if (e.key !== DB_KEY || usingSupabase()) return;
  loadDB();
  if (typeof render === 'function') render();
});

/* ---------- 업무 규칙 ---------- */
const Biz = {
  customer(id) { return db.customers.find(c => c.id === id); },
  // 이 번호로 볼 수 있는 환자 목록 (본인 + 보호자로 연결된 환자)
  patientsFor(phone) {
    const p = digits(phone);
    return db.customers.filter(c => c.phone === p || c.guardianPhone === p);
  },
  nextDue(c) { return c.lastInspection ? D.addMonths(c.lastInspection, db.settings.cycleMonths) : ''; },
  regionDay(c) { return db.settings.regionDays[c.region]; },
  activeReservation(cid) {
    const t = D.today();
    return db.reservations.filter(r => r.customerId === cid && r.status === '예약' && r.date >= t)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  },
  booked(date, slot, exceptId) {
    // Supabase 고객 화면: 다른 사람 예약은 건수만 받아 와요 (slot_counts)
    if (usingSupabase() && Remote.scope === 'customer') {
      const n = (Remote.counts || {})[`${date}|${slot}`] || 0;
      const mine = exceptId && db.reservations.find(r => r.id === exceptId && r.status === '예약' && r.date === date && r.slot === slot);
      return n - (mine ? 1 : 0);
    }
    return db.reservations.filter(r => r.date === date && r.slot === slot && r.status === '예약' && r.id !== exceptId).length;
  },
  remaining(date, slot, exceptId) { return Math.max(0, db.settings.capacity[slot] - Biz.booked(date, slot, exceptId)); },
  // 방문 전날 이전까지만 온라인 변경/취소 가능 → 방문일까지 2일 이상 남아야 함
  canChangeOnline(r) { return D.diff(D.today(), r.date) >= 2; },
  firstBookable() { return D.addDays(D.today(), 2); },
  lastBookable() { return D.addDays(D.today(), db.settings.bookAheadDays); },
  sendSMS(to, text, kind) {
    db.sms.unshift({ id: uid(), to: digits(to), text, kind: kind || '안내', at: new Date().toISOString() });
    saveDB();
  },
};
