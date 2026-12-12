/* =========================================================
   고객 화면 + 화면 전환(라우터)
   ========================================================= */

const $app = document.getElementById('app');

/* ---------- 선 아이콘 ---------- */
const ICON = {
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 15h2M14 15h2"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/>',
  kakao: '<path fill="currentColor" stroke="none" d="M12 3C6.48 3 2 6.58 2 11c0 2.85 1.86 5.35 4.67 6.77-.2.74-.74 2.7-.85 3.11-.13.52.19.51.4.37.17-.11 2.64-1.79 3.71-2.52.68.1 1.37.15 2.07.15 5.52 0 10-3.58 10-8S17.52 3 12 3z"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
  send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  chev: '<path d="M9 18l6-6-6-6"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
};
const ic = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

/* ---------- 로그인 상태 ---------- */
const Session = {
  get() { try { return JSON.parse(sessionStorage.getItem('o2care_session')); } catch (e) { return null; } },
  // 로그인 = 휴대폰 번호 + 환자 이름 (보호자는 보호자 번호 + 환자 이름)
  set(phone, name) { sessionStorage.setItem('o2care_session', JSON.stringify({ phone: digits(phone), name: String(name || '').trim() })); },
  clear() { sessionStorage.removeItem('o2care_session'); },
  phone() { const s = Session.get(); return s && s.phone; },
  patients() { const p = Session.phone(); return p ? Biz.patientsFor(p) : []; },
  // 로그인한 사람의 이름 (본인이면 환자 이름, 보호자면 보호자 이름)
  displayName() {
    const p = Session.phone(); if (!p) return '';
    const self = db.customers.find(c => c.phone === p); if (self) return self.name;
    const g = db.customers.find(c => c.guardianPhone === p); return g ? (g.guardianName || '보호자') : '';
  },
};

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400);
}
function go(hash) { location.hash = hash; }
function callBtn(label, cls) {
  return `<a class="btn ${cls || 'red'}" href="tel:${APP.phoneTel}">${ic('phone')} ${label || '전화하기'} ${APP.phone}</a>`;
}
function needLogin(next) {
  return `
    <h1>로그인이 필요해요</h1>
    <div class="card blue"><p>휴대폰 번호로 간단히 확인한 뒤 이용할 수 있어요.</p></div>
    <a class="btn" href="#/login?next=${encodeURIComponent(next)}">휴대폰 번호로 로그인</a>
    <a class="btn line" href="#/">처음 화면으로</a>`;
}
function stepsBar(cur, total) {
  return `<div class="steps" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < cur ? 'on' : ''}"></i>`).join('')}</div>
          <div class="step-label">${total}단계 중 ${cur}단계</div>`;
}
function ddayText(date) {
  const n = D.diff(D.today(), date);
  if (n === 0) return '오늘';
  return n > 0 ? `${n}일 남음` : `${-n}일 지남`;
}

/* =========================================================
   4-1. 홈
   ========================================================= */
function pageHome() {
  const pts = Session.patients();
  let greet = '';
  if (pts.length) {
    greet = `<div class="card greet">
     <div class="greet-info">
      <p><strong>${esc(Session.displayName())}</strong> 님, 안녕하세요.</p>
      ${pts.map(c => {
        const r = Biz.activeReservation(c.id), due = Biz.nextDue(c);
        const late = D.diff(D.today(), due) < 0;
        return `<div style="margin-top:12px">
          ${pts.length > 1 ? `<strong>${esc(c.name)} 님</strong><br>` : ''}
          ${r
            ? `<span class="badge green">예약됨</span> <strong>${D.fmt(r.date)} ${SLOT_LABEL[r.slot]}</strong> 방문 예정`
            : `다음 점검 예정일 <span class="big-date" style="font-size:1.25rem">${D.fmt(due)}</span>
               <span class="badge ${late ? 'red' : 'amber'}">${ddayText(due)}</span>`}
        </div>`;
      }).join('')}
     </div>
      <div class="greet-actions">
        <a class="btn line" href="#/mypage">내 기기·예약 내역 보기</a>
        <button class="btn gray" onclick="logout()">로그아웃</button>
      </div>
    </div>`;
  }

  return `
    <section class="hero">
      <!-- 메인 영상: 소리 없이 자동 재생·무한 반복, 뜨기 전에는 정지 이미지(poster).
           '움직임 줄이기' 설정 사용자에게는 자동 재생하지 않고 정지 이미지만 보여줌 -->
      <div class="hero-photo">
        <video class="hero-video" ${matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : 'autoplay'} muted loop playsinline preload="auto"
          poster="images/main-hero.jpg?v=2" aria-hidden="true" disablepictureinpicture>
          <source src="images/main-hero.mp4?v=7" type='video/mp4; codecs="avc1.640028"'>
          <!-- MP4(H.264)를 못 트는 브라우저(VS Code 미리보기 등)는 WebM으로 재생 -->
          <source src="images/main-hero.webm?v=4" type='video/webm; codecs="vp9"'>
        </video>
      </div>
      <div class="hero-inner">
        <div class="hero-text">
          <h1 class="hero-title">편안한 숨<br>건강한 일상을<br>이어드립니다</h1>
          <p class="hero-sub">가정용 산소발생기를 온라인에서 간편하게 사용하세요.</p>
          <div class="hero-actions">
            <a class="btn" href="#/reserve">점검 예약하기</a>
            <a class="btn line" href="#/products">제품 보기</a>
          </div>
        </div>
      </div>
    </section>
    <div class="home-body">
    ${greet}
    <h2 class="home-q">무엇을 도와드릴까요?</h2>
    <div class="big-menu">${homeMenuHTML()}</div>
    ${pts.length ? '' : `<div class="home-actions">
      <a class="btn line" href="#/login">이미 사용 중이세요? 로그인</a>
    </div>`}
    <div class="info-row">
      <a class="info-item info-call" href="tel:${APP.phoneTel}" aria-label="24시간 전화 상담 ${APP.phone} 전화 걸기"><span class="info-ico">${ic('phone')}</span><div><strong>24시간 전화 상담</strong><p>${APP.phone}</p></div></a>
      ${APP.kakaoChat
        ? `<a class="info-item info-kakao" href="${APP.kakaoChat}" target="_blank" rel="noopener" aria-label="카카오톡 1:1 상담 열기 (새 창)"><span class="info-ico">${ic('kakao')}</span><div><strong>카카오톡 상담</strong><p>채팅으로 편하게 물어보세요</p></div></a>`
        : `<div class="info-item"><span class="info-ico">${ic('pin')}</span><div><strong>서비스 지역</strong><p>대구 · 경북 · 경남 · 부산</p></div></div>`}
      <div class="info-item"><span class="info-ico">${ic('clock')}</span><div><strong>정기 방문 점검</strong><p>${db.settings.cycleMonths}~4개월마다 댁으로 방문</p></div></div>
    </div>
    <footer class="foot">
      ${esc(APP.name)} · 대표 전화 ${APP.phone} (24시간) · <a href="#/admin">관리자</a>
    </footer>
    </div>`;
}
function logout() { Session.clear(); toast('로그아웃했어요'); go('#/'); render(); }

/* =========================================================
   4-2. 로그인
   ========================================================= */
const LS = { step: 'phone', phone: '', name: '', next: '', sending: false };
const sameName = (a, b) => String(a || '').replace(/\s/g, '') === String(b || '').replace(/\s/g, '');

function pageLogin(params) {
  LS.next = params.get('next') || LS.next || '#/';
  return `
    <h1>로그인</h1>
    <p class="muted">렌탈 계약 때 알려주신 휴대폰 번호와 <strong>환자 이름</strong>을 입력해 주세요.<br>
      보호자는 보호자 휴대폰 번호와 환자 이름을 입력하면 돼요.</p>
    <label class="lbl" for="ph">휴대폰 번호</label>
    <input id="ph" type="tel" inputmode="numeric" autocomplete="tel" placeholder="010-0000-0000" value="${esc(fmtPhone(LS.phone))}">
    <label class="lbl" for="pn">환자 이름</label>
    <input id="pn" type="text" autocomplete="off" placeholder="홍길동" maxlength="30" value="${esc(LS.name)}" onkeydown="if(event.key==='Enter')loginSubmit()">
    <button class="btn" id="loginBtn" onclick="loginSubmit()">로그인</button>
    ${LS.step === 'notfound' ? `
      <div class="card red">
        <p style="font-size:1.15rem"><strong>등록된 정보와 맞지 않아요.</strong></p>
        <p>번호와 환자 이름을 다시 확인해 주세요. 전화 주시면 바로 확인해 드릴게요.</p>
        ${callBtn('전화하기')}
        <p class="small muted">처음 렌탈을 원하시면 <a href="#/consult">신규 상담 신청</a>을 해 주세요.</p>
      </div>` : ''}
    ${Remote.on ? '' : `<div class="demo-box"><strong>시제품 체험용</strong><br>
      환자 본인: 010-1111-1111 + 김영수<br>
      보호자(환자 2명): 010-9999-0000 + 김영수 또는 이순자<br>
      부산 고객: 010-3333-3333 + 박철호</div>`}`;
}
async function loginSubmit() {
  if (LS.sending) return;
  LS.phone = digits(document.getElementById('ph').value);
  LS.name = document.getElementById('pn').value.trim();
  if (LS.phone.length < 10 || LS.phone.length > 11) { toast('휴대폰 번호를 다시 확인해 주세요'); return; }
  if (!LS.name) { toast('환자 이름을 입력해 주세요'); return; }
  let ok;
  if (Remote.on) {
    const btn = document.getElementById('loginBtn');
    LS.sending = true; btn.disabled = true; btn.textContent = '확인 중…';
    try { ok = await Remote.custLoad(LS.phone, LS.name); }
    catch (e) {
      console.warn('[로그인]', dbErrText(e));
      LS.sending = false; btn.disabled = false; btn.textContent = '로그인';
      toast('지금 확인할 수 없어요. 잠시 후 다시 시도하거나 전화 주세요'); return;
    }
    LS.sending = false;
  } else {
    ok = Biz.patientsFor(LS.phone).some(c => sameName(c.name, LS.name));
  }
  if (!ok) { LS.step = 'notfound'; render(); return; }
  Session.set(LS.phone, LS.name);
  const next = LS.next;
  Object.assign(LS, { step: 'phone', phone: '', name: '', next: '' });
  toast('로그인했어요');
  // 보호자로 여러 환자가 연결되어 있으면 환자 목록부터 보여줌
  if (Session.patients().length > 1 && next === '#/') { go('#/patients'); return; }
  go(next);
}

/* 보호자 로그인 후: 연결된 환자 목록 */
function pagePatients() {
  const pts = Session.patients();
  if (!pts.length) return needLogin('#/patients');
  return `
    <h1>연결된 환자</h1>
    <p class="muted">${esc(Session.displayName())} 님이 관리하는 분들이에요.</p>
    ${pts.map(c => {
      const r = Biz.activeReservation(c.id);
      return `<div class="card">
        <h3 style="margin-top:0">${esc(c.name)} 님 <span class="badge">${esc(c.region)}</span></h3>
        <p class="muted small">${esc(c.address)}</p>
        <p>${r ? `<span class="badge green">예약됨</span> ${D.fmt(r.date)} ${SLOT_LABEL[r.slot]}`
                : `다음 점검 예정일 <strong>${D.fmt(Biz.nextDue(c))}</strong>`}</p>
        <div class="btn-row">
          <button class="btn sm" onclick="startReserve('${c.id}')">점검 예약</button>
          <button class="btn sm line" onclick="MP.pid='${c.id}';go('#/mypage')">자세히</button>
        </div>
      </div>`;
    }).join('')}
    <a class="btn line" href="#/">처음 화면으로</a>`;
}

/* =========================================================
   4-3. 점검 예약
   ========================================================= */
const RS = { pid: null, date: null, slot: null, contact: '', month: null, editId: null, mode: null, doneId: null };
function resetRS() { Object.assign(RS, { pid: null, date: null, slot: null, contact: '', month: null, editId: null, mode: null, doneId: null }); }
function startReserve(pid) { resetRS(); RS.pid = pid; go('#/reserve'); render(); }

function pageReserve() {
  const pts = Session.patients();
  if (!pts.length) return needLogin('#/reserve');
  if (RS.pid && !pts.find(c => c.id === RS.pid)) resetRS();
  if (!RS.pid && pts.length === 1) RS.pid = pts[0].id;

  // 환자 선택 (보호자)
  if (!RS.pid) {
    return `<h1>누구의 점검을 예약할까요?</h1>
      ${pts.map(c => `<button class="btn line" style="justify-content:space-between" onclick="RS.pid='${c.id}';render()">
        <span>${esc(c.name)} 님</span><span class="small">${esc(c.region)} ›</span></button>`).join('')}`;
  }
  const c = Biz.customer(RS.pid);

  // 예약 완료 화면
  if (RS.mode === 'done') {
    const r = db.reservations.find(x => x.id === RS.doneId);
    return `
      <div class="card blue" style="text-align:center">
        <div class="done-ico">${ic('check')}</div>
        <h1 style="margin:.2rem 0">예약이 완료됐어요</h1>
        <p class="big-date">${D.fmt(r.date)} ${SLOT_LABEL[r.slot]}</p>
        <p>${esc(c.name)} 님 댁으로 방문해요.</p>
      </div>
      <div class="card"><p>예약 내용을 문자로 보내드렸어요.</p>
        <p>정확한 방문 시간은 <strong>방문 전날</strong> 문자로 알려드려요.</p></div>
      <a class="btn" href="#/" onclick="resetRS()">처음 화면으로</a>`;
  }

  const existing = Biz.activeReservation(c.id);
  // 이미 예약이 있으면: 확인 / 변경 / 취소
  if (existing && !RS.mode) {
    const ok = Biz.canChangeOnline(existing);
    return `
      <h1>${esc(c.name)} 님 예약</h1>
      <div class="card blue">
        <p>방문 예정일</p>
        <p class="big-date">${D.fmt(existing.date)} ${SLOT_LABEL[existing.slot]}</p>
        <p class="muted">${SLOT_TIME[existing.slot]} · 연락처 ${esc(fmtPhone(existing.contactPhone))}</p>
      </div>
      ${ok ? `
        <button class="btn" onclick="RS.mode='edit';RS.editId='${existing.id}';render()">날짜 바꾸기</button>
        <button class="btn line" onclick="cancelReservation('${existing.id}')">예약 취소하기</button>
        <p class="small muted">방문 전날부터는 전화로만 바꾸거나 취소할 수 있어요.</p>`
      : `<div class="card amber"><p><strong>방문 전날부터는 전화로만</strong> 바꾸거나 취소할 수 있어요.</p></div>
         ${callBtn('전화로 변경하기', '')}`}
      ${pts.length > 1 ? `<button class="btn gray" onclick="resetRS();render()">다른 분 예약하기</button>` : ''}
      <a class="btn gray" href="#/">처음 화면으로</a>`;
  }

  const total = pts.length > 1 ? 4 : 3;
  const off = pts.length > 1 ? 1 : 0;
  const head = `<h1>${RS.mode === 'edit' ? '예약 날짜 바꾸기' : '점검 예약'}</h1>
    ${pts.length > 1 ? `<p class="muted">${esc(c.name)} 님 · <a href="#" onclick="resetRS();render();return false">다른 분 선택</a></p>` : ''}`;

  // 1) 날짜 선택
  if (!RS.date) {
    const day = Biz.regionDay(c);
    if (day === undefined || day === null || day === '') {
      return head + `<div class="card amber"><p>주소 지역 확인이 필요해요. 전화로 예약해 주세요.</p></div>${callBtn('전화로 예약하기', '')}`;
    }
    return head + stepsBar(1 + off, total) + `
      <h2>날짜를 골라 주세요</h2>
      <div class="card blue"><p><strong>${esc(c.region)}</strong> 지역은 매주 <strong>${DAY_NAMES[day]}요일</strong>에 방문해요.</p>
        <p class="small">테두리가 있는 날짜만 고를 수 있어요.</p></div>
      ${calendarHTML(c)}
      <button class="btn gray" onclick="${RS.mode === 'edit' ? "RS.mode=null;RS.editId=null;render()" : "go('#/')"}">뒤로</button>`;
  }

  // 2) 오전/오후
  if (!RS.slot) {
    return head + stepsBar(2 + off, total) + `
      <h2>${D.fmt(RS.date)}, 언제가 좋으세요?</h2>
      ${['am', 'pm'].map(s => {
        const left = Biz.remaining(RS.date, s, RS.editId);
        return `<button class="slot-btn" ${left ? '' : 'disabled'} onclick="RS.slot='${s}';render()">
          <strong>${SLOT_LABEL[s]}</strong> ${left ? `<span class="badge blue">${left}자리 남음</span>` : `<span class="badge red">마감</span>`}
          <span class="meta">${SLOT_TIME[s]}</span></button>`;
      }).join('')}
      <p class="small muted">정확한 시간은 방문 전날 문자로 알려드려요.</p>
      <button class="btn gray" onclick="RS.date=null;render()">날짜 다시 고르기</button>`;
  }

  // 3) 연락처 확인
  if (!RS.contact) RS.contact = Session.phone();
  return head + stepsBar(3 + off, total) + `
    <h2>방문 당일 연락받을 번호</h2>
    <p class="muted">기사님이 출발할 때 이 번호로 연락드려요.</p>
    <input id="contact" type="tel" inputmode="numeric" value="${esc(fmtPhone(RS.contact))}">
    <div class="card">
      <dl class="kv">
        <dt>환자</dt><dd>${esc(c.name)} 님</dd>
        <dt>주소</dt><dd>${esc(c.address)}</dd>
        <dt>방문일</dt><dd>${D.fmt(RS.date)} ${SLOT_LABEL[RS.slot]}</dd>
      </dl>
    </div>
    <button class="btn green" onclick="confirmReservation()">${RS.mode === 'edit' ? '이 날짜로 바꾸기' : '예약하기'}</button>
    <button class="btn gray" onclick="RS.slot=null;render()">뒤로</button>`;
}

function calendarHTML(c) {
  const first = Biz.firstBookable(), last = Biz.lastBookable(), due = Biz.nextDue(c);
  const regionDay = Biz.regionDay(c);
  if (!RS.month) {
    // 점검 예정일이 예약 가능 범위면 그 달부터, 아니면 첫 예약 가능 달
    const start = due && due > first && due <= last ? due : first;
    RS.month = start.slice(0, 7);
  }
  const [y, m] = RS.month.split('-').map(Number);
  const startDow = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const prevOK = RS.month > first.slice(0, 7), nextOK = RS.month < last.slice(0, 7);
  let cells = DAY_NAMES.map((d, i) => `<div class="dow ${i === 0 ? 'sun' : ''}">${d}</div>`).join('');
  for (let i = 0; i < startDow; i++) cells += '<div></div>';
  for (let d = 1; d <= days; d++) {
    const ds = `${RS.month}-${String(d).padStart(2, '0')}`;
    const inRange = ds >= first && ds <= last && D.dow(ds) === regionDay;
    const full = inRange && !Biz.remaining(ds, 'am', RS.editId) && !Biz.remaining(ds, 'pm', RS.editId);
    const isDue = ds === due;
    let cls = 'day', tag = '';
    if (inRange && !full) cls += ' open';
    if (full) { cls += ' full'; tag = '<span class="tag">마감</span>'; }
    if (isDue) { cls += ' due'; if (!tag) tag = '<span class="tag">예정일</span>'; }
    cells += inRange && !full
      ? `<button class="${cls}" onclick="RS.date='${ds}';render()" aria-label="${D.fmt(ds)} 선택">${d}${tag}</button>`
      : `<div class="${cls}">${d}${tag}</div>`;
  }
  const shift = n => { const d = new Date(y, m - 1 + n, 1); return D.ymd(d).slice(0, 7); };
  return `
    <div class="cal-head">
      <button class="cal-nav" ${prevOK ? '' : 'disabled'} onclick="RS.month='${shift(-1)}';render()" aria-label="이전 달">‹</button>
      <strong>${y}년 ${m}월</strong>
      <button class="cal-nav" ${nextOK ? '' : 'disabled'} onclick="RS.month='${shift(1)}';render()" aria-label="다음 달">›</button>
    </div>
    <div class="cal">${cells}</div>
    <div class="legend">
      <span><b class="lg-open"></b>예약 가능</span>
      <span><b class="lg-full"></b>마감</span>
      <span><b class="lg-due"></b>점검 예정일</span>
    </div>`;
}

let resSending = false;
async function confirmReservation() {
  if (resSending) return;
  const contact = digits(document.getElementById('contact').value);
  if (contact.length < 10 || contact.length > 11) { toast('연락처를 다시 확인해 주세요'); return; }
  if (!Biz.remaining(RS.date, RS.slot, RS.editId)) { toast('방금 마감됐어요. 다른 시간을 골라 주세요'); RS.slot = null; render(); return; }
  const c = Biz.customer(RS.pid);
  const isEdit = RS.mode === 'edit';
  let r;
  if (Remote.on) {
    // Supabase: 서버에서 본인 확인·요일·마감을 다시 확인한 뒤 저장
    const btn = document.querySelector('.btn.green');
    resSending = true; if (btn) { btn.disabled = true; btn.textContent = '저장 중…'; }
    try { r = await Remote.reserve(c.id, RS.date, RS.slot, contact, isEdit ? RS.editId : null); }
    catch (e) {
      resSending = false;
      const msg = dbErrText(e); toast(msg);
      if (/마감/.test(msg)) RS.slot = null;
      render(); return;
    }
    resSending = false;
  } else if (isEdit) {
    r = db.reservations.find(x => x.id === RS.editId);
    Object.assign(r, { date: RS.date, slot: RS.slot, contactPhone: contact, updatedAt: new Date().toISOString() });
  } else {
    r = { id: uid(), customerId: c.id, date: RS.date, slot: RS.slot, contactPhone: contact, status: '예약', by: Session.phone(), createdAt: new Date().toISOString() };
    db.reservations.push(r);
  }
  if (isEdit) Biz.sendSMS(contact, `[${APP.name}] ${c.name}님 점검 방문일이 ${D.fmt(r.date)} ${SLOT_LABEL[r.slot]}로 변경되었습니다. 정확한 시간은 방문 전날 안내드립니다.`, '예약변경');
  else Biz.sendSMS(contact, `[${APP.name}] ${c.name}님 정기 점검이 ${D.fmt(r.date)} ${SLOT_LABEL[r.slot]}로 예약되었습니다. 정확한 시간은 방문 전날 안내드립니다. 문의 ${APP.phone}`, '예약완료');
  saveDB();
  const pid = RS.pid; resetRS(); RS.pid = pid; RS.mode = 'done'; RS.doneId = r.id;
  render();
}
async function cancelReservation(id) {
  const r = db.reservations.find(x => x.id === id);
  if (!Biz.canChangeOnline(r)) { toast('방문 전날부터는 전화로 취소해 주세요'); return; }
  if (!confirm(`${D.fmt(r.date)} ${SLOT_LABEL[r.slot]} 예약을 취소할까요?`)) return;
  if (Remote.on) {
    try { await Remote.cancel(id); } catch (e) { toast(dbErrText(e)); return; }
  } else { r.status = '취소'; r.updatedAt = new Date().toISOString(); }
  const c = Biz.customer(r.customerId);
  Biz.sendSMS(r.contactPhone, `[${APP.name}] ${c.name}님 ${D.fmt(r.date)} 점검 예약이 취소되었습니다.`, '예약취소');
  saveDB(); toast('예약을 취소했어요'); render();
}

/* =========================================================
   4-4. 제품 소개
   · 사진은 images 폴더 파일 사용
   · 사양(spec)은 제조사 자료에서 확인된 값만 적고,
     확인 전인 제품은 spec 을 비워 두면 "상담 때 안내" 문구가 나옵니다.
   ========================================================= */
// detail: '이미지 경로' 를 넣으면 상세 페이지 아래에 '제조사 상세 설명' 이미지가 나옵니다 (지금은 없음).
const PRODUCTS = [
  {
    id: 'krober',
    name: '크로버 02-4.0 Premium',
    maker: '독일 Kröber 의료용 산소발생기',
    img: 'images/img02.jpg?v=2', fit: 'contain',   // ?v= : 사진을 바꾸면 숫자를 올려야 예전 사진이 안 보여요
    alt: '크로버 02-4.0 Premium 산소발생기 사진',
    points: ['31dB 조용한 소음', '디지털 표시창', '바퀴 달린 이동형'],
    spec: [
      ['산소 유량', '1~5 L/분'],
      ['소음', '31dB(A)'],
      ['소비 전력', '280W'],
      ['무게', '16kg'],
      ['크기', '520 × 210 × 540mm'],
      ['전원', '220V, 60Hz'],
    ],
  },
  {
    id: 'philips',
    name: '필립스 가정용 산소발생기',
    maker: 'Philips',
    img: 'images/img01.jpg?v=2', fit: 'contain',   // ?v= : 사진을 바꾸면 숫자를 올려야 예전 사진이 안 보여요
    alt: '필립스 가정용 산소발생기 사진',
    points: ['손잡이 일체형', '디지털 표시창', '바퀴 달린 이동형'],
    spec: null,
  },
  {
    id: 'compact',
    name: '가정용 산소발생기 (소형)',
    maker: '',
    img: 'images/img03.jpg', fit: 'contain',
    alt: '소형 가정용 산소발생기 사진',
    points: ['조작부 일체형', '바퀴 달린 이동형'],
    spec: null,
  },
];

const productSpec = p => p.spec
  ? `<dl class="kv product-spec">${p.spec.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`
  : `<p class="product-nospec">자세한 사양은 상담 때 안내해 드려요.</p>`;
const productPoints = p => `<ul class="product-points">${p.points.map(t => `<li>${ic('check')}${esc(t)}</li>`).join('')}</ul>`;

// #/products → 목록, #/products/<id> → 상세 (전용 상세페이지가 있는 제품은 PRODUCT_PAGES 사용)
function pageProducts(params) {
  const p = PRODUCTS.find(x => x.id === params.get('id'));
  if (!p) return productList();
  return PRODUCT_PAGES[p.id] ? PRODUCT_PAGES[p.id](p) : productDetail(p);
}

/* ---------- 크로버 Krober4.0 전용 상세페이지 (design/product-detail.html) ----------
   사진: images/krober/ */
const KD_ICON = {
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  calcheck: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="M9 15l2 2 4-4"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14.5c2.2.4 3.6 2 4 4.5"/>',
};
const kdIc = name => `<svg class="kd-ic" viewBox="0 0 24 24" aria-hidden="true">${KD_ICON[name] || ICON[name]}</svg>`;
const kdLogo = () => '<svg class="kd-logo" viewBox="0 0 64 64" aria-hidden="true"><circle class="logo-bg" cx="32" cy="32" r="32"/><rect class="logo-cross" x="27" y="14" width="10" height="36" rx="3"/><rect class="logo-cross" x="14" y="27" width="36" height="10" rx="3"/><circle class="logo-dot" cx="47" cy="17" r="5"/></svg>';

function kroberDetail() {
  const points = [
    ['point-handle.jpg', '본체 윗부분의 손잡이', '손잡이로 간편하게<br>들고 옮겨요', '본체 위 손잡이를 잡고 방에서 방으로 쉽게 옮길 수 있어요.'],
    ['point-humidifier.jpg', '눈금이 표시된 가습 물통', '가습 물통으로<br>촉촉한 산소를', '물통의 MAX·MIN 눈금 사이로 물을 채워 건조함을 덜어줘요.'],
    ['point-wheels.jpg', '본체 아래 바퀴', '바퀴가 달려<br>밀어서 이동해요', '무겁게 들 필요 없이 바닥에서 부드럽게 밀어 옮겨요.'],
  ];
  const services = [
    ['home', '방문 설치', '기사가 집으로 찾아가 설치하고 사용법을 알려드려요.'],
    ['tool', '3~4개월 정기 점검', '점검 시기가 되면 알려드리고, 날짜는 직접 골라요.'],
    ['clock', '24시간 긴급 전화', '기기에 이상이 생기면 밤에도 바로 연결돼요.'],
    ['people', '보호자 대리 예약', '멀리 사는 자녀분도 점검 예약을 대신할 수 있어요.'],
  ];
  const steps = [
    ['상담 신청', '온라인 또는 전화로 신청해요'], ['서류 확인', '처방전 등 필요 서류를 안내해요'],
    ['방문 설치', '집에 설치하고 사용법을 알려드려요'], ['정기 점검', '3~4개월마다 찾아가 점검해요'],
  ];
  const spec = [
    ['모델명', 'Krober4.0'],
    ['산소 농도', '0.2~4 L/분에서 93% ± 3%<br>4~5 L/분에서 90% ± 3%'],
    ['산소 유량', '최대 권장 유량 5 L/분'],
    ['소음', '약 31 dB'],
    ['크기', '535 × 203 × 520 mm<br><small>높이 × 너비 × 깊이, 바퀴 제외 기준</small>'],
    ['무게', '약 16 kg'],
    ['전원 / 소비전력', '220V / 280W'],
  ];
  const head = (eyebrow, title) => `<div class="kd-head"><span class="kd-eyebrow">${eyebrow}</span><h2>${title}</h2></div>`;
  return `
    <a class="back-link" href="#/products"><span class="flip">${ic('chev')}</span>제품 목록으로</a>
    <div class="kd">

      <section class="kd-hero">
        <div class="kd-brand">${kdLogo()}숨케어 렌탈</div>
        <p class="kd-kicker">가정용 의료 산소발생기</p>
        <h1>숨 쉬는 매일,<br>집에서 편안하게</h1>
        <p class="kd-lead">기기 대여부터 정기 방문 점검까지 한 번에 챙겨드려요</p>
        <div class="kd-hero-photo"><img src="images/krober/product-main.jpg" alt="흰색 본체에 파란 측면, 가습 물통과 바퀴가 달린 가정용 산소발생기 Krober4.0"></div>
        <div class="kd-chips">
          <div class="kd-chip">${kdIc('shield')}건강보험 대여 지원</div>
          <div class="kd-chip">${kdIc('calcheck')}3~4개월 정기 점검</div>
          <div class="kd-chip">${kdIc('phone')}24시간 긴급 전화</div>
        </div>
      </section>

      <section class="kd-sec">
        ${head('PRODUCT POINT', '한눈에 보는 제품 포인트')}
        ${points.map(([img, alt, title, desc], i) => `
        <div class="kd-point${i % 2 ? ' reverse' : ''}">
          <div class="kd-point-photo"><img src="images/krober/${img}" alt="${alt}" loading="lazy"></div>
          <div class="kd-point-text"><span class="kd-badge">POINT 0${i + 1}</span><h3>${title}</h3><p>${desc}</p></div>
        </div>`).join('')}
      </section>

      <section class="kd-sec navy">
        ${head('RENTAL SERVICE', '기기만 빌려드리지 않아요<br>사용하는 내내 곁에 있어요')}
        <div class="kd-services">
          ${services.map(([icon, t, d]) => `<div class="kd-service">${kdIc(icon)}<strong>${t}</strong><span>${d}</span></div>`).join('')}
        </div>
      </section>

      <section class="kd-sec light">
        ${head('HEALTH INSURANCE', '건강보험 요양비로<br>대여 부담을 덜어요')}
        <div class="kd-info">
          <div class="kd-info-row"><span class="kd-info-label">지원 대상</span><span class="kd-info-value">산소치료 처방을 받고 건강보험 산소치료 급여대상자로 등록된 분</span></div>
          <div class="kd-info-row"><span class="kd-info-label">공단 기준금액</span><div class="kd-prices"><div class="kd-price"><span>가정용</span><strong>월 12만원</strong></div><div class="kd-price"><span>휴대용</span><strong>월 20만원</strong></div></div></div>
          <div class="kd-info-row"><span class="kd-info-label">본인 부담</span><div class="kd-prices"><div class="kd-price"><span>가정용</span><strong>월 12,000원</strong></div><div class="kd-price"><span>휴대용</span><strong>월 20,000원</strong></div></div></div>
        </div>
        <p class="kd-note">지원 조건과 금액은 국민건강보험공단 기준에 따라 달라질 수 있어요.<br>자세한 내용은 상담 시 안내해 드려요.</p>
      </section>

      <section class="kd-sec">
        ${head('HOW TO START', '이렇게 시작해요')}
        <div class="kd-steps">
          ${steps.map(([t, d], i) => `<div class="kd-step"><span class="kd-step-num">${i + 1}</span><strong>${t}</strong><span>${d}</span></div>`).join('')}
        </div>
      </section>

      <section class="kd-sec light">
        ${head('SPECIFICATION', '제품 사양')}
        <dl class="kd-spec">${spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      </section>

      <section class="kd-cta">
        ${kdLogo()}
        <h2>처방전을 받으셨나요?<br>지금 상담을 신청하세요</h2>
        <p>대구 · 경북 · 경남 · 부산 방문 서비스</p>
        <div class="kd-cta-buttons">
          <a class="kd-btn primary" href="#/consult">상담 신청하기</a>
          <a class="kd-btn white" href="tel:${APP.phoneTel}">${ic('phone')}${APP.phone}</a>
        </div>
      </section>
    </div>`;
}
const PRODUCT_PAGES = { krober: kroberDetail };

function productList() {
  return `
    <h1>제품 소개</h1>
    <p class="muted">숨케어에서 렌탈하는 가정용 산소발생기예요. 제품을 누르면 자세한 설명을 볼 수 있어요.</p>

    <div class="product-grid">
      ${PRODUCTS.map(p => `
      <a class="product" href="#/products/${p.id}">
        <div class="product-img fit-${p.fit}"><img src="${p.img}" alt="${esc(p.alt)}" loading="lazy"></div>
        <div class="product-body">
          ${p.maker ? `<span class="badge blue">${esc(p.maker)}</span>` : ''}
          <h2 class="product-name">${esc(p.name)}</h2>
          ${productPoints(p)}
          <span class="product-more">자세히 보기 ${ic('chev')}</span>
        </div>
      </a>`).join('')}
    </div>

    <h2>렌탈하면 함께 받는 서비스</h2>
    <div class="info-row" style="margin-top:0">
      <div class="info-item"><span class="info-ico">${ic('clock')}</span><div><strong>정기 방문 점검</strong><p>${db.settings.cycleMonths}~4개월마다 댁으로 방문</p></div></div>
      <a class="info-item info-call" href="tel:${APP.phoneTel}" aria-label="24시간 전화 상담 ${APP.phone} 전화 걸기"><span class="info-ico">${ic('phone')}</span><div><strong>24시간 전화 상담</strong><p>${APP.phone}</p></div></a>
      <div class="info-item"><span class="info-ico">${ic('pin')}</span><div><strong>서비스 지역</strong><p>대구 · 경북 · 경남 · 부산</p></div></div>
    </div>

    <div class="card blue" style="margin-top:28px">
      <h3 style="margin-top:0">처음 렌탈하시나요?</h3>
      <p>신청서를 남기시면 전화로 제품 선택부터 설치까지 안내해 드려요.</p>
      <a class="btn" href="#/consult">신규 상담 신청하기</a>
    </div>`;
}

function productDetail(p) {
  return `
    <a class="back-link" href="#/products"><span class="flip">${ic('chev')}</span>제품 목록으로</a>

    <div class="pd">
      <div class="pd-img product-img fit-${p.fit}"><img src="${p.img}" alt="${esc(p.alt)}"></div>
      <div class="pd-info">
        ${p.maker ? `<span class="badge blue">${esc(p.maker)}</span>` : ''}
        <h1 class="pd-name">${esc(p.name)}</h1>
        ${productPoints(p)}
        <h2 class="pd-sub">제품 사양</h2>
        ${productSpec(p)}
        <div class="pd-actions">
          <a class="btn" href="#/consult">이 제품 렌탈 상담하기</a>
          ${callBtn('전화 문의', 'line')}
        </div>
      </div>
    </div>

    ${p.detail ? `
    <section class="pd-detail">
      <h2>제조사 상세 설명</h2>
      <img src="${p.detail}" alt="${esc(p.name)} 제조사 상세 설명 이미지" loading="lazy">
    </section>` : ''}

    <a class="btn gray pd-bottom" href="#/products">다른 제품 보기</a>`;
}

/* =========================================================
   4-5. 신규 상담 신청
   ========================================================= */
let consultDone = false;
function pageConsult() {
  if (consultDone) {
    return `
      <div class="card blue" style="text-align:center">
        <div class="done-ico">${ic('phone')}</div>
        <h1 style="margin:.2rem 0">상담 신청이 접수됐어요</h1>
        <p>말씀하신 시간에 전화드릴게요.</p>
      </div>
      <div class="card"><h3 style="margin-top:0">진행 순서</h3>
        <ol style="padding-left:1.2em;margin:0"><li>전화 상담</li><li>필요한 서류 안내</li><li>집으로 설치 방문</li></ol></div>
      <a class="btn" href="#/" onclick="consultDone=false">처음 화면으로</a>`;
  }
  return `
    <h1>신규 상담 신청</h1>
    <p class="muted">신청하시면 전화로 자세히 안내해 드려요.</p>

    <details class="faq" open><summary>누가 이용할 수 있나요?</summary><div>
      의사에게 <strong>가정 산소치료 처방</strong>을 받은 분이 이용할 수 있어요.<br>
      주로 만성 폐질환 등으로 혈액 속 산소가 부족한 분들이에요. 처방이 아직 없어도 상담은 가능해요.</div></details>
    <details class="faq"><summary>어떤 서류가 필요한가요?</summary><div>
      · 병원에서 받은 산소치료 처방전<br>
      · 검사 결과지 (산소 수치 검사)<br>
      · 건강보험 요양비 신청에 필요한 서류<br>
      정확한 서류는 상담할 때 하나씩 안내해 드려요.</div></details>
    <details class="faq"><summary>비용 지원을 받을 수 있나요?</summary><div>
      조건에 맞으면 <strong>국민건강보험 요양비</strong>로 렌탈 비용의 상당 부분을 지원받을 수 있어요.
      지원 조건과 본인 부담금은 상담할 때 자세히 알려드려요.</div></details>

    <h2>신청서</h2>
    <label class="lbl" for="cn">이름</label>
    <input id="cn" type="text" autocomplete="name" placeholder="홍길동">
    <label class="lbl" for="cp">연락처</label>
    <input id="cp" type="tel" inputmode="numeric" placeholder="010-0000-0000">
    <label class="lbl">설치 지역</label>
    <div class="choices two">
      ${['대구', '경북', '경남', '부산', '기타'].map(r => `<label class="choice"><input type="radio" name="creg" value="${r}"><span>${r}</span></label>`).join('')}
    </div>
    <label class="lbl">통화하기 편한 시간</label>
    <div class="choices two">
      ${['오전', '오후', '저녁', '아무 때나'].map(r => `<label class="choice"><input type="radio" name="ctime" value="${r}"><span>${r}</span></label>`).join('')}
    </div>
    <label class="lbl">산소치료 처방전이 있으세요?</label>
    <div class="choices two">
      ${['있어요', '없어요', '잘 모르겠어요'].map(r => `<label class="choice"><input type="radio" name="crx" value="${r}"><span>${r}</span></label>`).join('')}
    </div>
    <div class="card" style="margin-top:20px">
      <label class="choice"><input type="checkbox" id="cagree"><span>상담을 위한 개인정보(이름, 연락처, 지역) 수집·이용에 동의해요</span></label>
      <p class="small muted" style="margin-top:8px">상담 목적에만 쓰고, 상담이 끝나면 정해진 기간 뒤 지워요. 병명 같은 건강 정보는 여기에 적지 않아도 돼요.</p>
    </div>
    <button class="btn" id="csubmit" onclick="submitConsult()">상담 신청하기</button>`;
}
let consultSending = false;
async function submitConsult() {
  if (consultSending) return;
  const v = n => (document.querySelector(`input[name=${n}]:checked`) || {}).value || '';
  const name = document.getElementById('cn').value.trim(), phone = digits(document.getElementById('cp').value);
  if (!name) return toast('이름을 입력해 주세요');
  if (phone.length < 10 || phone.length > 11) return toast('연락처를 확인해 주세요');
  if (!v('creg')) return toast('설치 지역을 골라 주세요');
  if (!v('ctime')) return toast('통화 시간을 골라 주세요');
  if (!v('crx')) return toast('처방전 여부를 골라 주세요');
  if (!document.getElementById('cagree').checked) return toast('개인정보 동의가 필요해요');
  if (sb) {
    // Supabase에 저장 (관리자만 볼 수 있음)
    const btn = document.getElementById('csubmit');
    consultSending = true; btn.disabled = true; btn.textContent = '보내는 중…';
    const { error } = await sb.from('consults').insert({
      name, phone, region: v('creg'), call_time: v('ctime'), has_rx: v('crx'), agreed: true,
    });
    consultSending = false;
    if (error) {
      console.warn('[상담신청] 저장 실패:', error.message);
      btn.disabled = false; btn.textContent = '상담 신청하기';
      toast('신청을 보내지 못했어요. 잠시 후 다시 시도하거나 전화 주세요');
      return;
    }
  } else {
    // Supabase 연결 전(시제품): 이 브라우저에만 저장
    db.consults.unshift({ id: uid(), name, phone, region: v('creg'), callTime: v('ctime'), hasRx: v('crx'), status: '대기', createdAt: new Date().toISOString() });
  }
  Biz.sendSMS('관리자', `[신규상담] ${name} / ${v('creg')} / ${v('ctime')} 통화 희망`, '관리자알림');
  saveDB(); consultDone = true; render(); window.scrollTo(0, 0);
}

/* =========================================================
   4-6. 마이페이지
   ========================================================= */
const MP = { pid: null, gEdit: false };
function pageMyPage() {
  const pts = Session.patients();
  if (!pts.length) return needLogin('#/mypage');
  if (!MP.pid || !pts.find(c => c.id === MP.pid)) MP.pid = pts[0].id;
  const c = Biz.customer(MP.pid);
  const due = Biz.nextDue(c), r = Biz.activeReservation(c.id);
  const rxLeft = c.rxExpiry ? D.diff(D.today(), c.rxExpiry) : null;
  const myRes = db.reservations.filter(x => x.customerId === c.id).sort((a, b) => b.date.localeCompare(a.date));
  const isSelf = Session.phone() === c.phone;

  return `
    <h1>내 정보</h1>
    ${pts.length > 1 ? `<div class="tabs">${pts.map(p => `<button class="${p.id === c.id ? 'on' : ''}" onclick="MP.pid='${p.id}';MP.gEdit=false;render()">${esc(p.name)} 님</button>`).join('')}</div>` : ''}

    <div class="card my-profile">
      <p class="my-name"><strong>${esc(c.name)}</strong> 님</p>
      <p class="muted small">${esc(fmtPhone(c.phone))}${isSelf ? '' : ` · 보호자 <strong>${esc(Session.displayName())}</strong> 님으로 로그인했어요`}</p>
    </div>

    <div class="card blue">
      <p>다음 점검</p>
      ${r ? `<p class="big-date">${D.fmt(r.date)} ${SLOT_LABEL[r.slot]}</p><span class="badge green">예약됨</span>`
          : `<p class="big-date">${D.fmt(due)} 예정</p><span class="badge ${D.diff(D.today(), due) < 0 ? 'red' : 'amber'}">${ddayText(due)} · 아직 예약 전</span>
             <button class="btn" onclick="startReserve('${c.id}')">지금 예약하기</button>`}
    </div>

    ${rxLeft !== null && rxLeft <= 30 ? `<div class="card ${rxLeft < 0 ? 'red' : 'amber'}">
      <p><strong>처방전 ${rxLeft < 0 ? '기간이 지났어요' : `만료가 ${rxLeft}일 남았어요`}</strong></p>
      <p class="small">병원에서 처방전을 새로 받아 주세요. 궁금하면 전화 주세요.</p></div>` : ''}

    <h2>내 기기</h2>
    <div class="card"><dl class="kv">
      <dt>모델</dt><dd>${esc(c.model || '-')}</dd>
      <dt>일련번호</dt><dd>${esc(c.serial || '-')}</dd>
      <dt>설치일</dt><dd>${D.fmtFull(c.installDate)}</dd>
      <dt>처방전 만료</dt><dd>${D.fmtFull(c.rxExpiry)}</dd>
      <dt>주소</dt><dd>${esc(c.address)}</dd>
    </dl></div>

    <h2>예약 내역</h2>
    <div class="card">${myRes.length ? `<ul class="list">${myRes.map(x => `<li>
      <span>${D.fmt(x.date)} ${SLOT_LABEL[x.slot]}</span>
      <span class="badge ${x.status === '예약' ? 'blue' : x.status === '완료' ? 'green' : ''}">${x.status}</span></li>`).join('')}</ul>`
      : '<p class="muted">예약 내역이 없어요.</p>'}</div>

    <h2>지난 점검 이력</h2>
    <div class="card">${(c.history || []).length ? `<ul class="list">${[...c.history].sort().reverse().map(h => `<li><span>${D.fmtFull(h)}</span><span class="badge green">점검 완료</span></li>`).join('')}</ul>`
      : '<p class="muted">점검 이력이 없어요.</p>'}</div>

    <h2>보호자 연결</h2>
    <div class="card">
      ${c.guardianPhone ? `<dl class="kv"><dt>보호자</dt><dd>${esc(c.guardianName || '-')}</dd><dt>연락처</dt><dd>${esc(fmtPhone(c.guardianPhone))}</dd></dl>`
        : '<p class="muted">연결된 보호자가 없어요.</p>'}
      ${isSelf ? (MP.gEdit ? `
        <label class="lbl" for="gn">보호자 이름</label><input id="gn" type="text" value="${esc(c.guardianName)}">
        <label class="lbl" for="gp">보호자 휴대폰</label><input id="gp" type="tel" inputmode="numeric" value="${esc(fmtPhone(c.guardianPhone))}">
        <p class="small muted">보호자도 이 번호로 로그인해서 대신 예약할 수 있어요.</p>
        <div class="btn-row"><button class="btn" onclick="saveGuardian()">저장</button><button class="btn gray" onclick="MP.gEdit=false;render()">취소</button></div>
        ${c.guardianPhone ? `<button class="btn line" onclick="removeGuardian()">보호자 연결 끊기</button>` : ''}`
        : `<button class="btn line" onclick="MP.gEdit=true;render()">${c.guardianPhone ? '보호자 바꾸기' : '보호자 등록하기'}</button>`)
        : `<p class="small muted">보호자 변경은 환자 본인 번호로 로그인하거나 전화로 요청해 주세요.</p>`}
    </div>

    <button class="btn gray" onclick="logout()">로그아웃</button>`;
}
async function saveGuardian() {
  const c = Biz.customer(MP.pid);
  const name = document.getElementById('gn').value.trim(), phone = digits(document.getElementById('gp').value);
  if (phone && (phone.length < 10 || phone.length > 11)) return toast('휴대폰 번호를 확인해 주세요');
  if (phone === c.phone) return toast('본인 번호와 다른 번호를 넣어 주세요');
  if (Remote.on) {
    try { await Remote.setGuardian(c.id, name, phone); } catch (e) { return toast(dbErrText(e)); }
  } else { c.guardianName = name; c.guardianPhone = phone; }
  if (phone) Biz.sendSMS(phone, `[${APP.name}] ${c.name}님의 보호자로 등록되었습니다. 이 번호와 환자 이름으로 로그인해 점검 예약을 도와주실 수 있습니다.`, '보호자등록');
  saveDB(); MP.gEdit = false; toast('저장했어요'); render();
}
async function removeGuardian() {
  if (!confirm('보호자 연결을 끊을까요?')) return;
  const c = Biz.customer(MP.pid);
  if (Remote.on) {
    try { await Remote.setGuardian(c.id, '', ''); } catch (e) { return toast(dbErrText(e)); }
  } else { c.guardianName = ''; c.guardianPhone = ''; }
  saveDB(); MP.gEdit = false; toast('연결을 끊었어요'); render();
}

/* =========================================================
   4-7. 고객센터
   ========================================================= */
function pageSupport() {
  const rd = db.settings.regionDays;
  const faqs = [
    ['점검은 얼마나 자주 하나요?', `${db.settings.cycleMonths}~4개월마다 한 번 집으로 방문해 점검해요. 예정일 2주 전쯤 문자로 알려드려요.`],
    ['방문 시간은 언제 알 수 있나요?', '예약할 때는 오전/오후만 고르시고, 정확한 시간은 방문 전날 문자로 알려드려요.'],
    ['예약을 바꾸고 싶어요.', '방문 전날 이전까지는 이 사이트의 "점검 예약"에서 바꾸거나 취소할 수 있어요. 방문 전날부터는 전화로 연락 주세요.'],
    ['기계에서 알람이 울려요.', '산소가 나오지 않거나 숨이 차면 바로 전화 주세요(24시간). 급하지 않은 증상도 같은 번호로 알려 주시면 확인해 드려요.'],
    ['보호자가 대신 예약할 수 있나요?', '네. 보호자 번호가 등록되어 있으면 보호자 번호로 로그인해서 예약할 수 있어요. 보호자 한 분이 여러 환자를 함께 관리할 수도 있어요.'],
    ['로그인이 안 돼요.', '렌탈 계약 때 알려주신 번호로만 로그인할 수 있어요. 번호가 바뀌었으면 전화로 알려주세요.'],
    ['처방전 기간이 끝나면 어떻게 하나요?', '병원에서 처방전을 새로 받아야 계속 지원을 받을 수 있어요. 만료가 다가오면 문자로 알려드려요.'],
  ];
  return `
    <h1>고객센터</h1>
    <div class="card blue" style="text-align:center">
      <p>대표 전화 (24시간)</p>
      <p class="big-date" style="font-size:2rem">${APP.phone}</p>
      ${callBtn('전화하기', 'teal')}
    </div>
    <h2>자주 묻는 질문</h2>
    ${faqs.map(([q, a]) => `<details class="faq"><summary>${q}</summary><div>${a}</div></details>`).join('')}
    <h2>서비스 지역과 방문 요일</h2>
    <div class="card"><ul class="list">
      ${REGIONS.map(r => `<li><span>${r}</span><strong>${rd[r] !== undefined && rd[r] !== '' ? `매주 ${DAY_NAMES[rd[r]]}요일` : '전화 문의'}</strong></li>`).join('')}
    </ul>
    <p class="small muted" style="margin-top:8px">경북 북부: 안동·영주·문경·상주·예천·봉화·영양·청송·의성·울진 등<br>경북 남부: 포항·경주·구미·경산·영천·김천·칠곡 등</p></div>`;
}

/* =========================================================
   라우터
   ========================================================= */
const ROUTES = {
  '': pageHome, 'login': pageLogin, 'patients': pagePatients, 'reserve': pageReserve, 'products': pageProducts,
  'consult': pageConsult, 'mypage': pageMyPage, 'support': pageSupport,
  'admin': () => window.pageAdmin(),
};
let lastRoute = null;
function render() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const [route, sub] = path.split('/');
  const params = new URLSearchParams(qs || '');
  if (sub) params.set('id', sub);
  const fn = ROUTES[route] || pageHome;
  const isAdmin = route === 'admin';
  document.body.classList.toggle('admin', isAdmin);
  $app.classList.toggle('wide', isAdmin);
  document.getElementById('brandText').textContent = isAdmin ? `${APP.name} 관리자` : APP.name;
  $app.classList.toggle('is-home', route === '');
  document.getElementById('brand').href = isAdmin ? '#/admin' : '#/';
  renderTopnav();
  document.querySelectorAll('.topnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (route || 'home')));
  // Supabase: 관리자 화면 ↔ 고객 화면을 오가면 그 화면에 맞는 데이터를 불러와요
  if (Remote.on) {
    const need = isAdmin ? 'admin' : 'customer';
    if (Remote.scope !== need) {
      if (!Remote.switching) Remote.switching = Remote.switchTo(need).finally(() => { Remote.switching = null; render(); });
      // 로그인 정보가 필요한 화면만 기다리고, 처음 화면 등은 바로 보여줘요
      if (isAdmin || Session.get() || route === 'reserve') {
        $app.innerHTML = '<div class="card"><p class="muted">불러오는 중이에요…</p></div>';
        return;
      }
    }
  }
  $app.innerHTML = fn(params);
  startHeroVideo();
  if (path !== lastRoute) { window.scrollTo(0, 0); lastRoute = path; }
}

/* 메인 영상 재생: innerHTML로 넣은 <video>는 autoplay 속성만으로는 재생이 시작되지 않는 경우가 있어
   그린 뒤 직접 재생해요. ('움직임 줄이기' 설정이면 정지 이미지 그대로) */
function startHeroVideo() {
  const v = $app.querySelector('.hero-video');
  if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  v.muted = true;            // 자동 재생은 소리가 꺼져 있어야 허용돼요
  const p = v.play();
  if (p && p.catch) p.catch(() => {});   // 브라우저가 막으면 정지 이미지(poster)가 보여요
}
window.addEventListener('hashchange', () => {
  // 다른 화면으로 나가면 진행 중이던 단계 초기화
  const route = location.hash.replace(/^#\/?/, '').split(/[?/]/)[0];
  if (route !== 'reserve') resetRS();
  if (route !== 'consult') consultDone = false;
  if (route !== 'login') { LS.step = 'phone'; }
  render();
});

/* ---------- 휴대폰 햄버거 메뉴 ---------- */
function setMenu(open) {
  const bar = document.getElementById('topbar'), btn = document.getElementById('menuBtn');
  bar.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open);
  btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}
document.getElementById('menuBtn').addEventListener('click', () =>
  setMenu(!document.getElementById('topbar').classList.contains('open')));
window.addEventListener('hashchange', () => setMenu(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
document.addEventListener('click', e => { if (!e.target.closest('#topbar')) setMenu(false); });
document.title = `${APP.name} - 산소발생기 렌탈 고객센터`;
document.addEventListener('DOMContentLoaded', render);
