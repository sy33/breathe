/* =========================================================
   Supabase 데이터 연결 (고객 · 점검 예약 · 예약 설정)
   ---------------------------------------------------------
   · Supabase가 연결되어 있으면(sb) 고객·예약·설정을 Supabase에서 읽고 씁니다.
     (표 만들기: sql/06_고객_예약_테이블_만들기.sql)
   · 연결이 없으면 예전처럼 이 브라우저(localStorage)에만 저장합니다.
   · 화면 코드는 계속 db.customers / db.reservations / db.settings 를 씁니다.
     여기서 그 내용을 Supabase에서 채워 넣어요.
       - 관리자 화면: 모든 고객·예약 (관리자 로그인 후)
       - 고객 화면:   로그인한 번호+이름에 연결된 환자·예약만
   ========================================================= */

const CUST_MAP = [
  ['name', 'name'], ['phone', 'phone'], ['address', 'address'], ['region', 'region'],
  ['installDate', 'install_date'], ['lastInspection', 'last_inspection'], ['history', 'history'],
  ['guardianName', 'guardian_name'], ['guardianPhone', 'guardian_phone'],
  ['model', 'model'], ['serial', 'serial'], ['rxExpiry', 'rx_expiry'], ['note', 'note'],
];
const CUST_DATE_KEYS = ['installDate', 'lastInspection', 'rxExpiry'];

function custFromRow(r) {
  const c = { id: r.id };
  CUST_MAP.forEach(([k, col]) => { c[k] = r[col] ?? (k === 'history' ? [] : ''); });
  return c;
}
function custToRow(c) {
  const row = {};
  CUST_MAP.forEach(([k, col]) => {
    if (!(k in c)) return;
    let v = c[k];
    if (CUST_DATE_KEYS.includes(k)) v = v || null;          // 빈 날짜는 null
    else if (k === 'history') v = (v || []).filter(Boolean);
    else v = v ?? '';
    row[col] = v;
  });
  return row;
}
function resFromRow(r) {
  return {
    id: r.id, customerId: r.customer_id, date: r.visit_date, slot: r.slot, contactPhone: r.contact_phone,
    status: r.status, visitTime: r.visit_time || '', by: r.booked_by || '', createdAt: r.created_at, updatedAt: r.updated_at,
  };
}
function settingsFromRow(r) {
  return {
    regionDays: r.region_days || {}, capacity: { am: r.cap_am, pm: r.cap_pm },
    cycleMonths: r.cycle_months, bookAheadDays: r.book_ahead_days,
  };
}
function settingsToRow(s) {
  return {
    region_days: s.regionDays, cap_am: s.capacity.am, cap_pm: s.capacity.pm,
    cycle_months: s.cycleMonths, book_ahead_days: s.bookAheadDays,
  };
}
// Supabase 오류를 사람이 읽을 말로
function dbErrText(e) {
  if (!e) return '';
  if (e.code === '23505') return '이미 등록된 휴대폰 번호예요';
  if (e.code === '42501') return '권한이 없어요. 관리자 계정으로 다시 로그인해 주세요';
  if (e.code === 'PGRST205' || e.code === '42P01') return 'Supabase에 고객 표가 없어요. sql/06 파일을 먼저 실행해 주세요';
  return e.message || String(e);
}
// 1000줄씩 나눠서 전부 가져오기
async function fetchAll(table, order) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select('*').order(order).order('id').range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}

const Remote = {
  on: !!sb,
  scope: null,       // 'admin' | 'customer' : 지금 db에 들어 있는 데이터 범위
  switching: null,
  counts: null,      // 고객 화면 마감 표시용 { '2026-12-20|am': 2 }
  error: '',

  async loadSettings() {
    const { data, error } = await sb.from('app_settings').select('*').eq('id', 1).maybeSingle();
    if (error) throw error;
    if (data) db.settings = settingsFromRow(data);
  },
  async loadCounts() {
    const { data, error } = await sb.rpc('slot_counts');
    if (error) throw error;
    Remote.counts = {};
    (data || []).forEach(x => { Remote.counts[`${x.d}|${x.s}`] = x.n; });
  },
  // 고객 로그인 확인 + 내 환자·예약 불러오기 (틀리면 false)
  async custLoad(phone, name) {
    const { data, error } = await sb.rpc('cust_data', { p_phone: phone, p_name: name });
    if (error) throw error;
    if (!data) return false;
    db.customers = (data.customers || []).map(custFromRow);
    db.reservations = (data.reservations || []).map(resFromRow);
    return true;
  },
  async adminLoad() {
    await Remote.loadSettings();
    const [cs, rs] = await Promise.all([fetchAll('customers', 'name'), fetchAll('reservations', 'visit_date')]);
    db.customers = cs.map(custFromRow);
    db.reservations = rs.map(resFromRow);
  },
  // 관리자 화면 ↔ 고객 화면을 오갈 때 데이터 범위 바꾸기
  async switchTo(scope) {
    db.customers = []; db.reservations = []; Remote.counts = null; Remote.error = '';
    try {
      await Remote.loadSettings();
      if (scope === 'customer') {
        await Remote.loadCounts();
        const s = Session.get();
        if (s && s.phone && s.name) { if (!(await Remote.custLoad(s.phone, s.name))) Session.clear(); }
        else if (s) Session.clear();
      } else {
        Object.assign(ADM, { checked: false, loading: false });
      }
    } catch (e) {
      Remote.error = dbErrText(e);
      console.warn('[Supabase] 데이터를 불러오지 못했어요:', Remote.error);
    }
    Remote.scope = scope;
  },

  /* ----- 고객 화면에서 쓰는 기능 (번호+이름 확인 후 서버에서 처리) ----- */
  async reserve(customerId, date, slot, contact, editId) {
    const s = Session.get();
    const { data, error } = await sb.rpc('cust_reserve', {
      p_phone: s.phone, p_name: s.name, p_customer_id: customerId,
      p_date: date, p_slot: slot, p_contact: contact, p_edit_id: editId || null,
    });
    if (error) throw error;
    const r = resFromRow(data);
    db.reservations = db.reservations.filter(x => x.id !== r.id).concat(r);
    Remote.loadCounts().catch(() => {});
    return r;
  },
  async cancel(resId) {
    const s = Session.get();
    const { data, error } = await sb.rpc('cust_cancel', { p_phone: s.phone, p_name: s.name, p_res_id: resId });
    if (error) throw error;
    const r = resFromRow(data);
    db.reservations = db.reservations.filter(x => x.id !== r.id).concat(r);
    Remote.loadCounts().catch(() => {});
    return r;
  },
  async setGuardian(customerId, gName, gPhone) {
    const s = Session.get();
    const { data, error } = await sb.rpc('cust_set_guardian', {
      p_phone: s.phone, p_name: s.name, p_customer_id: customerId, p_g_name: gName, p_g_phone: gPhone,
    });
    if (error) throw error;
    const c = custFromRow(data);
    db.customers = db.customers.map(x => (x.id === c.id ? c : x));
    return c;
  },

  /* ----- 관리자 화면에서 쓰는 기능 (관리자 계정 권한으로 직접 수정) ----- */
  async updateRes(id, patch) {
    const row = {};
    if ('date' in patch) row.visit_date = patch.date;
    if ('slot' in patch) row.slot = patch.slot;
    if ('status' in patch) row.status = patch.status;
    if ('visitTime' in patch) row.visit_time = patch.visitTime;
    const { error } = await sb.from('reservations').update(row).eq('id', id);
    if (error) throw error;
  },
  async insertCustomer(c) {
    const { error } = await sb.from('customers').insert({ id: c.id, ...custToRow(c) });
    if (error) throw error;
  },
  async updateCustomer(id, patch) {
    const { error } = await sb.from('customers').update(custToRow(patch)).eq('id', id);
    if (error) throw error;
  },
  async upsertCustomers(list) {
    for (let i = 0; i < list.length; i += 500) {
      const { error } = await sb.from('customers').upsert(list.slice(i, i + 500).map(c => ({ id: c.id, ...custToRow(c) })), { onConflict: 'id' });
      if (error) throw error;
    }
  },
  async deleteCustomer(id) {
    const { error } = await sb.from('customers').delete().eq('id', id);
    if (error) throw error;
  },
  async saveSettings(s) {
    const { error } = await sb.from('app_settings').update(settingsToRow(s)).eq('id', 1);
    if (error) throw error;
  },
};
const newId = () => (Remote.on && window.crypto && crypto.randomUUID ? crypto.randomUUID() : uid());
