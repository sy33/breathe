/* =========================================================
   5. 관리자 화면 (방문 기사도 초기에는 이 화면을 함께 사용)
   ========================================================= */

const AD = { tab: 'res', from: null, to: null, region: '', editRes: null, faultFilter: '', q: '', custEdit: null };
const ADMIN_TABS = [
  ['res', '예약 현황'], ['fault', '고장 접수'], ['due', '미예약·안내'], ['consult', '신규 상담'],
  ['cust', '고객 데이터'], ['set', '설정'], ['sms', '문자 기록'],
];

/* 관리자 로그인 상태 (Supabase 연결 시: 관리자 계정 이메일 로그인) */
const ADM = { checked: false, loading: false, user: null, isAdmin: false, error: '' };

async function admAuthCheck() {
  ADM.loading = true; ADM.error = '';
  try {
    const { data: { session } } = await sb.auth.getSession();
    ADM.user = session ? session.user : null;
    ADM.isAdmin = false;
    if (ADM.user) {
      const adm = await sb.rpc('is_admin');
      if (adm.error) throw adm.error;
      ADM.isAdmin = adm.data === true;
      if (ADM.isAdmin) await Remote.adminLoad();
    }
  } catch (e) {
    ADM.error = dbErrText(e);
  }
  ADM.checked = true; ADM.loading = false; render();
}
async function admSbLogin() {
  const email = document.getElementById('adm-email').value.trim();
  const password = document.getElementById('adm-pw').value;
  if (!email || !password) return toast('이메일과 비밀번호를 입력하세요');
  const btn = document.getElementById('adm-login'); btn.disabled = true; btn.textContent = '로그인 중…';
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) { btn.disabled = false; btn.textContent = '로그인'; return toast('이메일 또는 비밀번호가 맞지 않아요'); }
  ADM.checked = false; CS.checked = false;
  admAuthCheck();
}
async function admLogout() {
  if (Remote.on) {
    await sb.auth.signOut();
    Object.assign(ADM, { checked: true, loading: false, user: null, isAdmin: false, error: '' });
    Object.assign(CS, { checked: false, user: null, isAdmin: false, list: [], error: '' });
    db.customers = []; db.reservations = [];
  } else sessionStorage.removeItem('o2care_admin');
  render();
}
function admSbLoginHTML() {
  if (ADM.user && !ADM.isAdmin) {
    return `<div style="max-width:460px;margin:0 auto">
      <h1>관리자 로그인</h1>
      ${ADM.error ? `<div class="card red"><p>확인하지 못했어요: ${esc(ADM.error)}</p></div>`
        : `<div class="card amber"><p><strong>${esc(ADM.user.email || '')}</strong> 계정은 아직 관리자로 등록되지 않았어요.</p>
          <p class="small">Supabase SQL Editor에서 sql/05_관리자계정_등록.sql 을 이 이메일로 실행해 주세요.</p></div>`}
      <button class="btn" onclick="ADM.checked=false;render()">다시 확인</button>
      <button class="btn gray" onclick="admLogout()">로그아웃</button></div>`;
  }
  return `<div style="max-width:420px;margin:0 auto">
    <h1>관리자 로그인</h1>
    <p class="small muted">고객 개인정보가 있어서 Supabase 관리자 계정으로 로그인해야 해요.</p>
    <label class="lbl" for="adm-email">이메일</label>
    <input id="adm-email" type="text" autocomplete="username" inputmode="email">
    <label class="lbl" for="adm-pw">비밀번호</label>
    <input id="adm-pw" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')admSbLogin()">
    <button class="btn" id="adm-login" onclick="admSbLogin()">로그인</button>
    ${ADM.error ? `<div class="card red"><p>${esc(ADM.error)}</p></div>` : ''}
    <a class="btn gray" href="#/">고객 화면으로</a></div>`;
}

window.pageAdmin = function () {
  if (Remote.on) {
    if (!ADM.checked) {
      if (!ADM.loading) { ADM.loading = true; setTimeout(admAuthCheck); }
      return '<div class="card"><p class="muted">관리자 정보를 불러오는 중이에요…</p></div>';
    }
    if (!ADM.user || !ADM.isAdmin) return admSbLoginHTML();
  } else if (sessionStorage.getItem('o2care_admin') !== '1') {
    return `<div style="max-width:420px;margin:0 auto">
      <h1>관리자 로그인</h1>
      <label class="lbl" for="apin">관리자 비밀번호</label>
      <input id="apin" type="password" inputmode="numeric" onkeydown="if(event.key==='Enter')adminLogin()">
      <button class="btn" onclick="adminLogin()">들어가기</button>
      <div class="demo-box">시제품 비밀번호: <strong>${APP.adminPin}</strong><br>실제 운영 시에는 계정별 로그인과 2단계 인증으로 바꿔야 해요.</div>
      <a class="btn gray" href="#/">고객 화면으로</a></div>`;
  }
  const pendingFault = db.faults.filter(f => f.status !== '처리완료').length;
  const pendingConsult = consultPendingCount();
  const count = { fault: pendingFault, consult: pendingConsult, due: dueList().length };
  const body = { res: admRes, fault: admFault, due: admDue, consult: admConsult, cust: admCust, set: admSet, sms: admSms }[AD.tab]();
  return `
    <div class="adm-tools" style="justify-content:space-between">
      <div class="tabs" style="margin:0">${ADMIN_TABS.map(([k, l]) => `<button class="${AD.tab === k ? 'on' : ''}" onclick="AD.tab='${k}';AD.editRes=null;render()">${l}${count[k] ? ` <span class="badge red">${count[k]}</span>` : ''}</button>`).join('')}</div>
      <div><a class="btn sm gray" href="#/">고객 화면</a><button class="btn sm gray" onclick="admLogout()">로그아웃</button></div>
    </div>
    ${Remote.on && ADM.error ? `<div class="card red"><p>데이터를 불러오지 못했어요: ${esc(ADM.error)}</p>
      <button class="btn sm" onclick="ADM.checked=false;render()">다시 불러오기</button></div>` : ''}
    ${body}`;
};
function adminLogin() {
  if (document.getElementById('apin').value === APP.adminPin) { sessionStorage.setItem('o2care_admin', '1'); render(); }
  else toast('비밀번호가 맞지 않아요');
}
const fmtDT = iso => { const d = new Date(iso); return `${D.ymd(d).slice(5).replace('-', '/')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const regionSelect = (id, val, onchange) => `<select id="${id}" onchange="${onchange || ''}"><option value="">전체 권역</option>${REGIONS.map(r => `<option ${r === val ? 'selected' : ''}>${r}</option>`).join('')}</select>`;

/* ---------- 예약 현황 ---------- */
function admRes() {
  const t = D.today();
  // 고객은 오늘+2일 ~ 예약 가능 기간(설정의 bookAheadDays)까지 예약할 수 있어서, 처음 조회 기간도 그만큼 잡아요
  const lastDay = Biz.lastBookable();
  if (!AD.from) { AD.from = t; AD.to = lastDay; }
  const list = db.reservations
    .filter(r => r.date >= AD.from && r.date <= AD.to)
    .filter(r => !AD.region || (Biz.customer(r.customerId) || {}).region === AD.region)
    .sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
  const byDate = {};
  list.forEach(r => (byDate[r.date] = byDate[r.date] || []).push(r));
  const tomorrow = D.addDays(t, 1);
  const tmrCount = db.reservations.filter(r => r.date === tomorrow && r.status === '예약').length;
  const todayCount = db.reservations.filter(r => r.date === t && r.status === '예약').length;

  return `
    <div class="stat-row">
      <div class="stat"><span class="muted small">오늘 방문</span><b>${todayCount}건</b></div>
      <div class="stat"><span class="muted small">내일 방문 (전날 문자 대상)</span><b>${tmrCount}건</b></div>
      <div class="stat"><span class="muted small">조회 기간 예약</span><b>${list.filter(r => r.status === '예약').length}건</b></div>
    </div>
    <div class="adm-tools">
      <input type="date" id="rf" value="${AD.from}" onchange="AD.from=this.value;render()"> ~
      <input type="date" id="rt" value="${AD.to}" onchange="AD.to=this.value;render()">
      ${regionSelect('rr', AD.region, 'AD.region=this.value;render()')}
      <button class="btn sm line" onclick="AD.from='${t}';AD.to='${t}';render()">오늘</button>
      <button class="btn sm line" onclick="AD.from='${tomorrow}';AD.to='${tomorrow}';render()">내일</button>
      <button class="btn sm line" onclick="AD.from='${t}';AD.to='${D.addDays(t, 13)}';render()">2주</button>
      <button class="btn sm line" onclick="AD.from='${t}';AD.to='${lastDay}';render()">앞으로 전체</button>
      <button class="btn sm line" onclick="window.print()">인쇄 (기사용)</button>
    </div>
    ${!list.length ? '<div class="card"><p class="muted">이 기간에 예약이 없어요.</p></div>' : Object.keys(byDate).map(date => {
      const rs = byDate[date], cap = db.settings.capacity;
      const am = rs.filter(r => r.slot === 'am' && r.status === '예약').length, pm = rs.filter(r => r.slot === 'pm' && r.status === '예약').length;
      return `<h3>${D.fmt(date)} <span class="badge">${[...new Set(rs.map(r => (Biz.customer(r.customerId) || {}).region))].join(', ')}</span>
        <span class="badge ${am >= cap.am ? 'red' : 'blue'}">오전 ${am}/${cap.am}</span> <span class="badge ${pm >= cap.pm ? 'red' : 'blue'}">오후 ${pm}/${cap.pm}</span></h3>
        <div class="table-wrap"><table class="adm-table">
        <tr><th>시간</th><th>환자</th><th>주소</th><th>당일 연락처</th><th>특이사항</th><th>상태</th><th>처리</th></tr>
        ${rs.map(r => resRow(r)).join('')}</table></div>`;
    }).join('')}`;
}
function resRow(r) {
  const c = Biz.customer(r.customerId) || { name: '(삭제된 고객)' };
  const st = { '예약': 'blue', '완료': 'green', '취소': '' }[r.status];
  const editing = AD.editRes === r.id;
  return `<tr>
    <td><strong>${SLOT_LABEL[r.slot]}</strong>${r.visitTime ? `<br><span class="small">${esc(r.visitTime)} 안내됨</span>` : ''}</td>
    <td>${esc(c.name)}</td>
    <td>${esc(c.address || '')}</td>
    <td>${esc(fmtPhone(r.contactPhone))}</td>
    <td class="small">${esc(c.note || '')}</td>
    <td><span class="badge ${st}">${r.status}</span></td>
    <td>${r.status === '예약' ? `
      <div class="inline-form">
        <input type="text" id="vt-${r.id}" placeholder="예) 10:30" style="width:90px" value="${esc(r.visitTime || '')}">
        <button class="btn sm" onclick="sendVisitTime('${r.id}')">전날 시간 문자</button>
      </div>
      ${editing ? `<div class="inline-form">
        <input type="date" id="ed-${r.id}" value="${r.date}">
        <select id="es-${r.id}"><option value="am" ${r.slot === 'am' ? 'selected' : ''}>오전</option><option value="pm" ${r.slot === 'pm' ? 'selected' : ''}>오후</option></select>
        <button class="btn sm" onclick="adminMoveRes('${r.id}')">변경 + 문자</button>
        <button class="btn sm gray" onclick="AD.editRes=null;render()">닫기</button></div>`
      : `<button class="btn sm green" onclick="completeRes('${r.id}')">점검 완료</button>
         <button class="btn sm line" onclick="AD.editRes='${r.id}';render()">일정 변경</button>
         <button class="btn sm gray" onclick="adminCancelRes('${r.id}')">취소</button>`}` : ''}</td></tr>`;
}
// Supabase 연결 시 먼저 저장하고, 실패하면 알림 후 중단 (성공하면 true)
async function admWrite(fn) {
  if (!Remote.on) return true;
  try { await fn(); return true; }
  catch (e) { toast('저장하지 못했어요: ' + dbErrText(e)); return false; }
}
async function sendVisitTime(id) {
  const r = db.reservations.find(x => x.id === id), c = Biz.customer(r.customerId) || { name: '' };
  const tm = document.getElementById('vt-' + id).value.trim();
  if (!tm) return toast('방문 시간을 입력하세요');
  if (!(await admWrite(() => Remote.updateRes(id, { visitTime: tm })))) return;
  r.visitTime = tm;
  Biz.sendSMS(r.contactPhone, `[${APP.name}] 내일(${D.fmt(r.date)}) ${tm}쯤 ${c.name}님 댁에 점검 방문 예정입니다. 변경은 ${APP.phone}로 연락 주세요.`, '방문전날');
  saveDB(); toast('방문 시간 문자를 보냈어요'); render();
}
async function adminMoveRes(id) {
  const r = db.reservations.find(x => x.id === id), c = Biz.customer(r.customerId) || { name: '', region: '' };
  const nd = document.getElementById('ed-' + id).value, ns = document.getElementById('es-' + id).value;
  if (!nd) return;
  if (!Biz.remaining(nd, ns, r.id) && !confirm('그 시간대는 이미 꽉 찼어요. 그래도 넣을까요?')) return;
  if (D.dow(nd) !== Biz.regionDay(c) && !confirm(`${c.region} 방문 요일이 아니에요. 그래도 바꿀까요?`)) return;
  if (!(await admWrite(() => Remote.updateRes(id, { date: nd, slot: ns, visitTime: '' })))) return;
  Object.assign(r, { date: nd, slot: ns, visitTime: '', updatedAt: new Date().toISOString() });
  Biz.sendSMS(r.contactPhone, `[${APP.name}] 죄송합니다. 회사 사정으로 ${c.name}님 점검 방문일이 ${D.fmt(nd)} ${SLOT_LABEL[ns]}로 변경되었습니다. 문의 ${APP.phone}`, '예약변경');
  saveDB(); AD.editRes = null; toast('변경하고 문자를 보냈어요'); render();
}
async function completeRes(id) {
  const r = db.reservations.find(x => x.id === id), c = Biz.customer(r.customerId);
  if (!confirm(`${c ? c.name + '님 ' : ''}점검을 완료 처리할까요?\n마지막 점검일이 ${D.fmt(r.date)}로 바뀌어요.`)) return;
  let next = null;
  if (c) {
    const history = (c.history || []).includes(r.date) ? (c.history || []) : [...(c.history || []), r.date];
    next = { history, lastInspection: !c.lastInspection || r.date > c.lastInspection ? r.date : c.lastInspection };
  }
  if (!(await admWrite(async () => {
    await Remote.updateRes(id, { status: '완료' });
    if (next) await Remote.updateCustomer(c.id, next);
  }))) return;
  r.status = '완료';
  if (next) Object.assign(c, next);
  saveDB(); toast('완료 처리했어요. 다음 예정일이 다시 계산됐어요'); render();
}
async function adminCancelRes(id) {
  const r = db.reservations.find(x => x.id === id), c = Biz.customer(r.customerId) || { name: '' };
  if (!confirm('예약을 취소하고 고객에게 문자를 보낼까요?')) return;
  if (!(await admWrite(() => Remote.updateRes(id, { status: '취소' })))) return;
  r.status = '취소';
  Biz.sendSMS(r.contactPhone, `[${APP.name}] ${c.name}님 ${D.fmt(r.date)} 점검 예약이 취소되었습니다. 다시 예약하시려면 ${APP.phone}로 연락 주세요.`, '예약취소');
  saveDB(); render();
}

/* ---------- 고장 접수 ---------- */
function admFault() {
  const list = db.faults.filter(f => !AD.faultFilter || f.status === AD.faultFilter);
  return `
    <div class="adm-tools">
      <select onchange="AD.faultFilter=this.value;render()">
        ${['', '접수', '확인중', '방문예정', '처리완료'].map(s => `<option value="${s}" ${AD.faultFilter === s ? 'selected' : ''}>${s || '전체 상태'}</option>`).join('')}
      </select>
      <span class="muted small">고객이 온라인 접수하면 관리자 알림 문자가 발송돼요 (문자 기록 참고).</span>
    </div>
    ${!list.length ? '<div class="card"><p class="muted">고장 접수가 없어요.</p></div>' : `
    <div class="table-wrap"><table class="adm-table">
      <tr><th>접수 시각</th><th>환자</th><th>권역 / 연락처</th><th>증상</th><th>메모</th><th>사진</th><th>상태</th></tr>
      ${list.map(f => {
        const c = Biz.customer(f.customerId) || {};
        return `<tr>
          <td>${fmtDT(f.createdAt)}</td>
          <td><strong>${esc(c.name)}</strong><br><span class="small">${esc(c.model || '')} ${esc(c.serial || '')}</span></td>
          <td>${esc(c.region)}<br>${esc(fmtPhone(f.reporter))}</td>
          <td>${f.symptoms.map(s => `<span class="badge amber">${esc(s)}</span>`).join(' ')}</td>
          <td class="small">${esc(f.memo)}</td>
          <td>${f.photo ? `<img class="thumb" src="${f.photo}" alt="첨부 사진" onclick="window.open().document.write('<img src=&quot;'+this.src+'&quot; style=&quot;max-width:100%&quot;>')">` : '-'}</td>
          <td><select onchange="setFaultStatus('${f.id}',this.value)">
            ${['접수', '확인중', '방문예정', '처리완료'].map(s => `<option ${f.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`;
      }).join('')}</table></div>`}`;
}
function setFaultStatus(id, s) { db.faults.find(f => f.id === id).status = s; saveDB(); toast('상태를 바꿨어요'); render(); }

/* ---------- 미예약 고객 / 처방전 만료 ---------- */
function dueList() {
  const limit = D.addDays(D.today(), 14);
  return db.customers.filter(c => { const due = Biz.nextDue(c); return due && due <= limit && !Biz.activeReservation(c.id); })
    .sort((a, b) => Biz.nextDue(a).localeCompare(Biz.nextDue(b)));
}
function admDue() {
  const t = D.today();
  const due = dueList();
  const rx = db.customers.filter(c => c.rxExpiry && D.diff(t, c.rxExpiry) <= 30).sort((a, b) => a.rxExpiry.localeCompare(b.rxExpiry));
  const lastSent = (cid, kind) => { const s = db.sms.find(m => m.cid === cid && m.kind === kind); return s ? fmtDT(s.at) : ''; };
  return `
    <h2 style="margin-top:.5rem">미예약 고객 <span class="badge red">${due.length}명</span></h2>
    <p class="muted small">점검 예정일이 지났거나 2주 안으로 다가오는데 예약이 없는 고객이에요.</p>
    ${due.length ? `<button class="btn sm" onclick="sendDueAll()">전체에게 예약 안내 문자 보내기</button>
    <div class="table-wrap"><table class="adm-table">
      <tr><th>환자</th><th>권역</th><th>마지막 점검</th><th>점검 예정일</th><th>연락처</th><th>최근 안내</th><th></th></tr>
      ${due.map(c => { const d = Biz.nextDue(c), n = D.diff(t, d); return `<tr>
        <td><strong>${esc(c.name)}</strong></td><td>${esc(c.region)}</td><td>${c.lastInspection}</td>
        <td>${d} <span class="badge ${n < 0 ? 'red' : 'amber'}">${n < 0 ? `${-n}일 지남` : `D-${n}`}</span></td>
        <td>${esc(fmtPhone(c.phone))}${c.guardianPhone ? `<br><span class="small">보호자 ${esc(fmtPhone(c.guardianPhone))}</span>` : ''}</td>
        <td class="small">${lastSent(c.id, '예약안내') || '-'}</td>
        <td><button class="btn sm line" onclick="sendDue('${c.id}')">예약 안내 문자</button></td></tr>`; }).join('')}
    </table></div>` : '<div class="card"><p class="muted">모두 예약되어 있어요.</p></div>'}

    <h2>처방전 만료 임박 (30일 이내) <span class="badge amber">${rx.length}명</span></h2>
    ${rx.length ? `<div class="table-wrap"><table class="adm-table">
      <tr><th>환자</th><th>권역</th><th>만료일</th><th>연락처</th><th>최근 안내</th><th></th></tr>
      ${rx.map(c => { const n = D.diff(t, c.rxExpiry); return `<tr>
        <td><strong>${esc(c.name)}</strong></td><td>${esc(c.region)}</td>
        <td>${c.rxExpiry} <span class="badge ${n < 0 ? 'red' : 'amber'}">${n < 0 ? '만료됨' : `D-${n}`}</span></td>
        <td>${esc(fmtPhone(c.phone))}</td><td class="small">${lastSent(c.id, '처방전') || '-'}</td>
        <td><button class="btn sm line" onclick="sendRx('${c.id}')">만료 안내 문자</button></td></tr>`; }).join('')}
    </table></div>` : '<div class="card"><p class="muted">만료 임박 고객이 없어요.</p></div>'}
    <p class="small muted">실제 운영 시에는 예정일 2주 전, 처방전 만료 30일 전에 자동으로 발송되도록 설정합니다.</p>`;
}
function dueMsg(c) {
  return `[${APP.name}] ${c.name}님 정기 점검 시기(${D.fmt(Biz.nextDue(c))})가 다가왔어요. 아래에서 편한 날짜로 예약해 주세요.\n${location.origin}${location.pathname}#/reserve`;
}
function sendDue(id) {
  const c = Biz.customer(id);
  Biz.sendSMS(c.guardianPhone || c.phone, dueMsg(c), '예약안내'); db.sms[0].cid = c.id; saveDB();
  toast(`${c.name}님께 보냈어요`); render();
}
function sendDueAll() {
  const list = dueList(); if (!confirm(`${list.length}명에게 예약 안내 문자를 보낼까요?`)) return;
  list.forEach(c => { Biz.sendSMS(c.guardianPhone || c.phone, dueMsg(c), '예약안내'); db.sms[0].cid = c.id; });
  saveDB(); toast('보냈어요'); render();
}
function sendRx(id) {
  const c = Biz.customer(id);
  Biz.sendSMS(c.phone, `[${APP.name}] ${c.name}님 산소치료 처방전이 ${D.fmt(c.rxExpiry)}에 만료돼요. 병원에서 새 처방전을 받아 주세요. 문의 ${APP.phone}`, '처방전');
  db.sms[0].cid = c.id; saveDB(); toast('보냈어요'); render();
}

/* ---------- 신규 상담 ----------
   Supabase 연결 시: consults 테이블에서 불러옴 (관리자 계정 로그인 필요)
   연결 전(시제품): 이 브라우저에 저장된 신청만 보임
   -------------------------------- */
const CONSULT_STATUS = ['대기', '통화완료', '서류안내', '설치예정', '설치완료', '보류'];
const CS = { checked: false, loading: false, user: null, isAdmin: false, list: [], error: '', filter: '' };

function admConsult() {
  return sb ? consultSupabaseHTML() : consultLocalHTML();
}
function consultPendingCount() {
  return sb ? CS.list.filter(c => c.status === '대기').length : db.consults.filter(c => c.status === '대기').length;
}

/* Supabase 모드 */
function consultSupabaseHTML() {
  if (!CS.checked && !CS.loading) { CS.loading = true; setTimeout(csRefresh); }
  if (!CS.checked || CS.loading) return '<div class="card"><p class="muted">상담 신청을 불러오는 중이에요…</p></div>';

  if (!CS.user) {
    return `<div class="card" style="max-width:460px">
      <h3 style="margin-top:0">상담 신청 보기 – 관리자 로그인</h3>
      <p class="small muted">상담 신청에는 개인정보가 있어서 Supabase 관리자 계정으로 한 번 더 로그인해야 볼 수 있어요.</p>
      <label class="lbl" for="cs-email">이메일</label>
      <input id="cs-email" type="text" autocomplete="username" inputmode="email">
      <label class="lbl" for="cs-pw">비밀번호</label>
      <input id="cs-pw" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')csLogin()">
      <button class="btn" id="cs-login" onclick="csLogin()">로그인</button>
      <p class="small muted">계정 만들기와 관리자 등록은 sql/05_관리자계정_등록.sql 을 참고하세요.</p>
    </div>`;
  }

  const head = `<div class="adm-tools" style="justify-content:space-between">
      <div class="adm-tools" style="margin:0">
        <select onchange="CS.filter=this.value;render()">
          <option value="">전체 상태</option>${CONSULT_STATUS.map(s => `<option ${CS.filter === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <button class="btn sm line" onclick="csRefresh()">새로고침</button>
        <span class="small muted">총 ${CS.list.length}건 · 대기 ${consultPendingCount()}건</span>
      </div>
      <span class="small muted">${esc(CS.user.email || '')} <button class="btn sm gray" onclick="csLogout()">상담 보기 로그아웃</button></span>
    </div>`;

  if (CS.error) return head + `<div class="card red"><p>불러오지 못했어요: ${esc(CS.error)}</p></div>`;
  if (!CS.isAdmin) return head + `<div class="card amber"><p><strong>이 계정은 아직 관리자로 등록되지 않았어요.</strong></p>
      <p class="small">Supabase SQL Editor에서 sql/05_관리자계정_등록.sql 을 이 이메일로 실행한 뒤 [새로고침]을 눌러 주세요.</p></div>`;

  const list = CS.list.filter(c => !CS.filter || c.status === CS.filter);
  if (!list.length) return head + '<div class="card"><p class="muted">상담 신청이 없어요.</p></div>';
  return head + `
    <div class="table-wrap"><table class="adm-table">
      <tr><th>신청 시각</th><th>이름</th><th>연락처</th><th>설치 지역</th><th>통화 시간</th><th>처방전</th><th>상태</th><th>메모</th><th></th></tr>
      ${list.map(c => `<tr>
        <td class="nowrap">${fmtDT(c.created_at)}</td>
        <td><strong>${esc(c.name)}</strong></td>
        <td class="nowrap"><a href="tel:${esc(c.phone)}">${esc(fmtPhone(c.phone))}</a></td>
        <td>${esc(c.region)}</td><td>${esc(c.call_time)}</td><td>${esc(c.has_rx)}</td>
        <td><select onchange="csSetStatus(${Number(c.id)},this.value)">${CONSULT_STATUS.map(s => `<option ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        <td><input type="text" value="${esc(c.admin_memo || '')}" placeholder="메모" maxlength="500" onchange="csSetMemo(${Number(c.id)},this.value)" style="min-width:160px"></td>
        <td><button class="btn sm gray" onclick="csDelete(${Number(c.id)})">삭제</button></td></tr>`).join('')}
    </table></div>
    <p class="small muted">상담이 끝난 신청 정보는 보관 기간이 지나면 삭제해 주세요.</p>`;
}

async function csRefresh() {
  CS.loading = true; CS.error = ''; render();
  try {
    const { data: { session } } = await sb.auth.getSession();
    CS.user = session ? session.user : null;
    if (CS.user) {
      const adm = await sb.rpc('is_admin');
      if (adm.error) throw adm.error;
      CS.isAdmin = adm.data === true;
      if (CS.isAdmin) {
        const { data, error } = await sb.from('consults').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        CS.list = data || [];
      } else CS.list = [];
    }
  } catch (e) {
    CS.error = e.message || String(e);
  }
  CS.checked = true; CS.loading = false; render();
}
async function csLogin() {
  const email = document.getElementById('cs-email').value.trim();
  const password = document.getElementById('cs-pw').value;
  if (!email || !password) return toast('이메일과 비밀번호를 입력하세요');
  const btn = document.getElementById('cs-login'); btn.disabled = true; btn.textContent = '로그인 중…';
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) { btn.disabled = false; btn.textContent = '로그인'; return toast('이메일 또는 비밀번호가 맞지 않아요'); }
  csRefresh();
}
// 상담 보기 로그아웃 = 관리자 화면 전체 로그아웃 (같은 Supabase 계정)
function csLogout() { return admLogout(); }
async function csSetStatus(id, status) {
  const { error } = await sb.from('consults').update({ status }).eq('id', id);
  if (error) { toast('저장하지 못했어요: ' + error.message); return csRefresh(); }
  const c = CS.list.find(x => x.id === id); if (c) c.status = status;
  toast('상태를 바꿨어요'); render();
}
async function csSetMemo(id, memo) {
  const admin_memo = memo.trim() || null;
  const { error } = await sb.from('consults').update({ admin_memo }).eq('id', id);
  if (error) return toast('메모를 저장하지 못했어요: ' + error.message);
  const c = CS.list.find(x => x.id === id); if (c) c.admin_memo = admin_memo;
  toast('메모를 저장했어요');
}
async function csDelete(id) {
  if (!confirm('이 상담 신청을 삭제할까요? 되돌릴 수 없어요.')) return;
  const { error } = await sb.from('consults').delete().eq('id', id);
  if (error) return toast('삭제하지 못했어요: ' + error.message);
  CS.list = CS.list.filter(x => x.id !== id); toast('삭제했어요'); render();
}

/* 시제품 모드 (Supabase 연결 전) */
function consultLocalHTML() {
  const note = '<div class="demo-box">Supabase에 연결되지 않아 <strong>이 브라우저에서 보낸 신청만</strong> 보여요. 연결하면 모든 신청이 여기에 모입니다. (sql/README.md 참고)</div>';
  return note + (!db.consults.length ? '<div class="card"><p class="muted">상담 신청이 없어요.</p></div>' : `
    <div class="table-wrap"><table class="adm-table">
      <tr><th>신청 시각</th><th>이름</th><th>연락처</th><th>설치 지역</th><th>통화 시간</th><th>처방전</th><th>상태</th><th></th></tr>
      ${db.consults.map(c => `<tr>
        <td>${fmtDT(c.createdAt)}</td><td><strong>${esc(c.name)}</strong></td><td><a href="tel:${esc(c.phone)}">${esc(fmtPhone(c.phone))}</a></td>
        <td>${esc(c.region)}</td><td>${esc(c.callTime)}</td><td>${esc(c.hasRx)}</td>
        <td><select onchange="setConsult('${c.id}',this.value)">${CONSULT_STATUS.map(s => `<option ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        <td><button class="btn sm gray" onclick="delConsult('${c.id}')">삭제</button></td></tr>`).join('')}
    </table></div>
    <p class="small muted">상담이 끝난 신청 정보는 보관 기간이 지나면 삭제해 주세요.</p>`);
}
function setConsult(id, s) { db.consults.find(c => c.id === id).status = s; saveDB(); render(); }
function delConsult(id) { if (!confirm('삭제할까요?')) return; db.consults = db.consults.filter(c => c.id !== id); saveDB(); render(); }

/* ---------- 고객 데이터 (엑셀 업로드/다운로드) ---------- */
const COLS = [
  ['name', '환자 이름', true], ['phone', '휴대폰 번호', true], ['address', '주소', true],
  ['installDate', '설치일', true], ['lastInspection', '마지막 점검일', true],
  ['region', '권역', false], ['guardianName', '보호자 이름', false], ['guardianPhone', '보호자 휴대폰', false],
  ['model', '기기 모델명', false], ['serial', '일련번호', false], ['rxExpiry', '처방전 만료일', false], ['note', '특이사항', false],
];
function admCust() {
  const q = AD.q.trim();
  const list = db.customers.filter(c => !q || [c.name, c.phone, c.address, c.guardianName, c.guardianPhone].join(' ').includes(q) || c.phone.includes(digits(q) || '@'))
    .filter(c => !AD.region || c.region === AD.region);
  return `
    ${AD.custEdit ? custFormHTML() : `<button class="btn" style="max-width:260px" onclick="AD.custEdit='new';render()">+ 고객 한 명 추가</button>`}
    <div class="card">
      <h3 style="margin-top:0">엑셀 업로드</h3>
      <p class="small muted">엑셀(.xlsx) 또는 CSV 파일을 올리면 휴대폰 번호 기준으로 기존 고객은 수정, 새 고객은 추가돼요.<br>
      필수 칸: ${COLS.filter(c => c[2]).map(c => c[1]).join(', ')} · 선택 칸: ${COLS.filter(c => !c[2]).map(c => c[1]).join(', ')}<br>
      권역 칸이 비어 있으면 주소로 자동 지정해요. 병명·상병코드는 올리지 마세요.</p>
      <div class="adm-tools">
        <input type="file" id="upfile" accept=".xlsx,.xls,.csv" onchange="uploadCustomers(this)">
        <button class="btn sm line" onclick="downloadCustomers(true)">빈 양식 받기</button>
        <button class="btn sm line" onclick="downloadCustomers(false)">전체 고객 다운로드</button>
      </div>
      <div id="upresult"></div>
    </div>
    <div class="adm-tools">
      <input type="text" placeholder="이름·번호·주소 검색" value="${esc(AD.q)}" onchange="AD.q=this.value;render()">
      ${regionSelect('cr', AD.region, 'AD.region=this.value;render()')}
      <span class="muted small">${list.length}명</span>
    </div>
    <div class="table-wrap"><table class="adm-table">
      <tr><th>이름</th><th>휴대폰</th><th>권역</th><th>주소</th><th>마지막 점검</th><th>다음 예정</th><th>보호자</th><th>기기</th><th>처방전 만료</th><th>특이사항</th><th></th></tr>
      ${list.map(c => `<tr>
        <td><strong>${esc(c.name)}</strong></td><td>${esc(fmtPhone(c.phone))}</td>
        <td><select onchange="setRegion('${c.id}',this.value)"><option value="">미지정</option>${REGIONS.map(r => `<option ${r === c.region ? 'selected' : ''}>${r}</option>`).join('')}</select></td>
        <td class="small">${esc(c.address)}</td><td>${c.lastInspection || '-'}</td><td>${Biz.nextDue(c) || '-'}</td>
        <td class="small">${esc(c.guardianName)} ${esc(fmtPhone(c.guardianPhone))}</td>
        <td class="small">${esc(c.model)} ${esc(c.serial)}</td><td>${c.rxExpiry || '-'}</td><td class="small">${esc(c.note)}</td>
        <td class="nowrap"><button class="btn sm line" onclick="AD.custEdit='${c.id}';render();window.scrollTo(0,0)">수정</button>
          <button class="btn sm gray" onclick="delCustomer('${c.id}')">삭제</button></td></tr>`).join('')}
    </table></div>`;
}

/* 고객 한 명 추가 / 수정 */
function custFormHTML() {
  const isNew = AD.custEdit === 'new';
  const c = isNew ? {} : (Biz.customer(AD.custEdit) || {});
  const v = k => esc(c[k] || '');
  const field = (k, label, input) => `<div class="cf-field"><label class="lbl" for="cf-${k}">${label}</label>${input}</div>`;
  const text = (k, label, ph, max) => field(k, label, `<input id="cf-${k}" type="text" maxlength="${max || 50}" placeholder="${ph || ''}" value="${v(k)}">`);
  const tel = (k, label) => field(k, label, `<input id="cf-${k}" type="tel" inputmode="numeric" placeholder="010-0000-0000" value="${esc(fmtPhone(c[k] || ''))}">`);
  const date = (k, label) => field(k, label, `<input id="cf-${k}" type="date" value="${v(k)}">`);
  return `<div class="card blue">
    <h3 style="margin-top:0">${isNew ? '고객 한 명 추가' : `${esc(c.name)} 님 정보 수정`}</h3>
    <p class="small muted"><strong>*</strong> 표시는 꼭 입력해 주세요. 병명·상병코드는 적지 마세요.</p>
    <div class="cust-form">
      ${text('name', '환자 이름 *', '홍길동', 30)}
      ${tel('phone', '휴대폰 번호 *')}
      ${field('address', '주소 *', `<input id="cf-address" type="text" maxlength="200" placeholder="대구 수성구 OO동 123" value="${v('address')}">`)}
      ${field('region', '권역', `<select id="cf-region"><option value="">주소로 자동 지정</option>${REGIONS.map(r => `<option ${r === c.region ? 'selected' : ''}>${r}</option>`).join('')}</select>`)}
      ${date('lastInspection', '마지막 점검일 *')}
      ${date('installDate', '설치일')}
      ${text('guardianName', '보호자 이름', '', 30)}
      ${tel('guardianPhone', '보호자 휴대폰')}
      ${text('model', '기기 모델명', 'OC-5000')}
      ${text('serial', '일련번호', 'OC5-25-0001')}
      ${date('rxExpiry', '처방전 만료일')}
      ${field('note', '특이사항', `<input id="cf-note" type="text" maxlength="500" placeholder="예) 방문 전 전화 필수" value="${v('note')}">`)}
    </div>
    <div class="btn-row">
      <button class="btn" id="cf-save" onclick="saveCustomerForm()">${isNew ? '추가하기' : '저장하기'}</button>
      <button class="btn gray" onclick="AD.custEdit=null;render()">닫기</button>
    </div>
  </div>`;
}
async function saveCustomerForm() {
  const g = k => document.getElementById('cf-' + k).value;
  const rec = {
    name: g('name').trim(), phone: digits(g('phone')), address: g('address').trim(), region: g('region'),
    lastInspection: g('lastInspection'), installDate: g('installDate'),
    guardianName: g('guardianName').trim(), guardianPhone: digits(g('guardianPhone')),
    model: g('model').trim(), serial: g('serial').trim(), rxExpiry: g('rxExpiry'), note: g('note').trim(),
  };
  const badPhone = p => p.length < 10 || p.length > 11;
  if (!rec.name) return toast('환자 이름을 입력하세요');
  if (badPhone(rec.phone)) return toast('휴대폰 번호를 확인하세요');
  if (!rec.address) return toast('주소를 입력하세요');
  if (!rec.lastInspection) return toast('마지막 점검일을 입력하세요');
  if (rec.guardianPhone && badPhone(rec.guardianPhone)) return toast('보호자 휴대폰 번호를 확인하세요');
  if (rec.guardianPhone && rec.guardianPhone === rec.phone) return toast('보호자 번호가 환자 번호와 같아요');
  if (!rec.region) rec.region = guessRegion(rec.address);
  const isNew = AD.custEdit === 'new';
  const dup = db.customers.find(c => c.phone === rec.phone && c.id !== AD.custEdit);
  if (dup) return toast(`이미 등록된 휴대폰 번호예요 (${dup.name})`);

  const btn = document.getElementById('cf-save'); btn.disabled = true;
  let c;
  if (isNew) {
    c = { id: newId(), history: [rec.lastInspection], ...rec };
    if (!(await admWrite(() => Remote.insertCustomer(c)))) { btn.disabled = false; return; }
    db.customers.push(c);
  } else {
    c = Biz.customer(AD.custEdit);
    const history = (c.history || []).includes(rec.lastInspection) ? (c.history || []) : [...(c.history || []), rec.lastInspection];
    const next = { ...rec, history };
    if (!(await admWrite(() => Remote.updateCustomer(c.id, next)))) { btn.disabled = false; return; }
    Object.assign(c, next);
  }
  saveDB(); AD.custEdit = null;
  toast(isNew ? `${c.name} 님을 추가했어요` : '저장했어요');
  if (!rec.region) toast('주소로 권역을 알 수 없어요. 권역을 직접 골라 주세요');
  render();
}

async function setRegion(id, r) {
  if (!(await admWrite(() => Remote.updateCustomer(id, { region: r })))) return render();
  Biz.customer(id).region = r; saveDB(); toast('권역을 바꿨어요');
}
async function delCustomer(id) {
  const c = Biz.customer(id);
  if (!confirm(`${c.name} 고객을 삭제할까요? 예약 기록도 함께 삭제돼요.`)) return;
  if (!(await admWrite(() => Remote.deleteCustomer(id)))) return;
  db.customers = db.customers.filter(x => x.id !== id);
  db.reservations = db.reservations.filter(r => r.customerId !== id);
  if (AD.custEdit === id) AD.custEdit = null;
  saveDB(); render();
}

function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(v => String(v).trim()));
}
function uploadCustomers(input) {
  const f = input.files[0]; if (!f) return;
  const isCSV = /\.csv$/i.test(f.name);
  const rd = new FileReader();
  rd.onload = () => {
    let rows;
    try {
      if (isCSV) rows = parseCSV(rd.result);
      else {
        if (!window.XLSX) { alert('엑셀 읽기 도구를 불러오지 못했어요. 인터넷 연결을 확인하거나 CSV로 저장해서 올려 주세요.'); return; }
        const wb = XLSX.read(rd.result, { type: 'array', cellDates: true });
        rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
        rows = rows.filter(r => r.some(v => String(v).trim()));
      }
    } catch (e) { alert('파일을 읽지 못했어요: ' + e.message); return; }
    importRows(rows); input.value = '';
  };
  isCSV ? rd.readAsText(f, 'utf-8') : rd.readAsArrayBuffer(f);
}
async function importRows(rows) {
  if (rows.length < 2) return showUp('데이터가 없어요.', 'red');
  const header = rows[0].map(h => String(h).replace(/\s/g, ''));
  const idx = {};
  COLS.forEach(([k, label]) => { idx[k] = header.indexOf(label.replace(/\s/g, '')); });
  const missing = COLS.filter(([k, , req]) => req && idx[k] < 0).map(c => c[1]);
  if (missing.length) return showUp(`필수 칸이 없어요: ${missing.join(', ')}`, 'red');

  let added = 0, updated = 0; const errors = [];
  // 바뀐 고객을 먼저 복사본에 모은 뒤, (Supabase면) 한꺼번에 저장하고 화면에 반영
  const work = new Map();   // phone → 저장할 고객 (기존 고객은 복사본)
  const findByPhone = p => work.get(p) || db.customers.find(c => c.phone === p);
  rows.slice(1).forEach((r, i) => {
    const get = k => (idx[k] >= 0 ? r[idx[k]] : '');
    const rec = {
      name: String(get('name')).trim(), phone: digits(get('phone')), address: String(get('address')).trim(),
      installDate: D.normalize(get('installDate')), lastInspection: D.normalize(get('lastInspection')),
      region: String(get('region')).trim(), guardianName: String(get('guardianName')).trim(), guardianPhone: digits(get('guardianPhone')),
      model: String(get('model')).trim(), serial: String(get('serial')).trim(), rxExpiry: D.normalize(get('rxExpiry')), note: String(get('note')).trim(),
    };
    const line = i + 2;
    if (!rec.name || rec.phone.length < 10 || !rec.address) { errors.push(`${line}행: 이름·휴대폰·주소를 확인하세요`); return; }
    if (!rec.lastInspection) { errors.push(`${line}행 (${rec.name}): 마지막 점검일 형식을 확인하세요`); return; }
    if (rec.phone.length > 11) { errors.push(`${line}행 (${rec.name}): 휴대폰 번호 자릿수를 확인하세요`); return; }
    if (rec.name.length > 30 || rec.address.length > 200) { errors.push(`${line}행: 이름(30자)·주소(200자)가 너무 길어요`); return; }
    rec.guardianName = rec.guardianName.slice(0, 30); rec.model = rec.model.slice(0, 50);
    rec.serial = rec.serial.slice(0, 50); rec.note = rec.note.slice(0, 500);
    if (!REGIONS.includes(rec.region)) rec.region = guessRegion(rec.address);
    if (!rec.region) errors.push(`${line}행 (${rec.name}): 권역을 알 수 없어 '미지정'으로 등록했어요`);
    if (rec.guardianPhone && rec.guardianPhone.length !== 10 && rec.guardianPhone.length !== 11) {
      errors.push(`${line}행 (${rec.name}): 보호자 휴대폰을 확인하세요 (비워서 등록했어요)`); rec.guardianPhone = '';
    }
    const found = findByPhone(rec.phone);
    if (found) {
      const ex = work.get(rec.phone) || { ...found, history: [...(found.history || [])] };
      Object.keys(rec).forEach(k => { if (rec[k] !== '' || COLS.find(c => c[0] === k)[2]) ex[k] = rec[k]; });
      if (!ex.history.includes(rec.lastInspection)) ex.history.push(rec.lastInspection);
      if (!work.has(rec.phone) && db.customers.includes(found)) updated++;
      work.set(rec.phone, ex);
    } else {
      work.set(rec.phone, { id: newId(), history: [rec.lastInspection], ...rec }); added++;
    }
  });
  const list = [...work.values()];
  if (Remote.on && list.length) {
    showUp(`${list.length}명 저장 중…`, 'blue');
    try { await Remote.upsertCustomers(list); }
    catch (e) { return showUp(`저장하지 못했어요: ${esc(dbErrText(e))}<br>아무것도 바뀌지 않았을 수 있어요. 파일을 확인한 뒤 다시 올려 주세요.`, 'red'); }
  }
  list.forEach(c => {
    const i = db.customers.findIndex(x => x.id === c.id);
    if (i >= 0) db.customers[i] = c; else db.customers.push(c);
  });
  saveDB(); render();
  showUp(`추가 ${added}명 · 수정 ${updated}명${errors.length ? `<br><br><strong>확인 필요 ${errors.length}건</strong><br>${errors.map(esc).join('<br>')}` : ''}`, errors.length ? 'amber' : 'green');
}
function showUp(html, cls) { const el = document.getElementById('upresult'); if (el) el.innerHTML = `<div class="card ${cls}"><p>${html}</p></div>`; }

function downloadCustomers(template) {
  const header = COLS.map(c => c[1]);
  const rows = template ? [['홍길동', '010-1234-5678', '대구 수성구 OO동 123', '2025-01-15', '2025-10-20', '대구', '홍보호', '010-9876-5432', 'OC-5000', 'OC5-25-0001', '2026-06-30', '']]
    : db.customers.map(c => COLS.map(([k]) => (k === 'phone' || k === 'guardianPhone') ? fmtPhone(c[k]) : (c[k] || '')));
  const name = template ? '고객_업로드_양식' : `고객목록_${D.today()}`;
  if (window.XLSX) {
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    ws['!cols'] = header.map(() => ({ wch: 16 }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '고객');
    XLSX.writeFile(wb, name + '.xlsx');
  } else {
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name + '.csv'; a.click();
  }
}

/* ---------- 설정 ---------- */
function admSet() {
  const s = db.settings;
  return `
    <div class="card">
      <h3 style="margin-top:0">권역별 방문 요일</h3>
      <p class="small muted">고객은 자기 권역 요일에만 예약할 수 있어요.</p>
      <div class="setting-grid">
        ${REGIONS.map(r => `<label for="rd-${r}">${r}</label>
          <select id="rd-${r}" data-region="${r}" class="rd">${[1, 2, 3, 4, 5, 6, 0].map(d => `<option value="${d}" ${s.regionDays[r] === d ? 'selected' : ''}>${DAY_NAMES[d]}요일</option>`).join('')}
          <option value="" ${s.regionDays[r] === '' || s.regionDays[r] === undefined ? 'selected' : ''}>온라인 예약 안 받음</option></select>`).join('')}
      </div>
    </div>
    <div class="card">
      <h3 style="margin-top:0">시간대별 최대 예약 건수</h3>
      <div class="setting-grid">
        <label for="cap-am">오전</label><input id="cap-am" type="number" min="0" max="20" value="${s.capacity.am}">
        <label for="cap-pm">오후</label><input id="cap-pm" type="number" min="0" max="20" value="${s.capacity.pm}">
      </div>
    </div>
    <div class="card">
      <h3 style="margin-top:0">점검 주기 · 예약 범위</h3>
      <div class="setting-grid">
        <label for="cyc">점검 주기</label><select id="cyc">${[3, 4].map(n => `<option value="${n}" ${s.cycleMonths === n ? 'selected' : ''}>${n}개월</option>`).join('')}</select>
        <label for="ahead">예약 가능 기간</label><select id="ahead">${[30, 45, 60, 90].map(n => `<option value="${n}" ${s.bookAheadDays === n ? 'selected' : ''}>오늘부터 ${n}일</option>`).join('')}</select>
      </div>
    </div>
    <button class="btn" style="max-width:320px" onclick="saveSettings()">설정 저장</button>
    ${Remote.on ? '' : `<div class="card amber" style="margin-top:30px">
      <h3 style="margin-top:0">시제품 데이터 초기화</h3>
      <p class="small">모든 고객·예약·접수 기록을 지우고 예시 데이터로 되돌려요.</p>
      <button class="btn sm red" onclick="if(confirm('정말 초기화할까요?')){resetDB();toast('초기화했어요');render()}">예시 데이터로 초기화</button>
    </div>`}`;
}
async function saveSettings() {
  const s = JSON.parse(JSON.stringify(db.settings));
  document.querySelectorAll('select.rd').forEach(el => { s.regionDays[el.dataset.region] = el.value === '' ? '' : Number(el.value); });
  s.capacity.am = Math.min(50, Math.max(0, Number(document.getElementById('cap-am').value) || 0));
  s.capacity.pm = Math.min(50, Math.max(0, Number(document.getElementById('cap-pm').value) || 0));
  s.cycleMonths = Number(document.getElementById('cyc').value);
  s.bookAheadDays = Number(document.getElementById('ahead').value);
  if (!(await admWrite(() => Remote.saveSettings(s)))) return;
  db.settings = s;
  saveDB(); toast('설정을 저장했어요'); render();
}

/* ---------- 문자 기록 ---------- */
function admSms() {
  return `
    <p class="muted small">시제품에서는 실제 문자를 보내지 않고 여기에 기록만 해요. 운영 시 문자/알림톡 서비스와 연결합니다.</p>
    ${!db.sms.length ? '<div class="card"><p class="muted">기록이 없어요.</p></div>' : `
    <div class="table-wrap"><table class="adm-table">
      <tr><th>시각</th><th>종류</th><th>받는 사람</th><th>내용</th></tr>
      ${db.sms.slice(0, 200).map(m => `<tr><td>${fmtDT(m.at)}</td><td><span class="badge">${esc(m.kind)}</span></td>
        <td>${esc(fmtPhone(m.to) || m.to || '관리자')}</td><td style="white-space:pre-wrap">${esc(m.text)}</td></tr>`).join('')}
    </table></div>`}`;
}
