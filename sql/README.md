# Supabase로 메뉴 관리하기

사이트의 **상단 메뉴**와 **홈 화면 메뉴 카드**를 Supabase에서 바꿀 수 있습니다.
디자인은 그대로이고, 메뉴의 이름·설명·순서·아이콘·보이기/숨기기만 Supabase에서 관리합니다.

| 파일 | 하는 일 | 언제 |
|---|---|---|
| `01_메뉴테이블_만들기.sql` | 메뉴를 담을 표(menus)와 보안 설정 만들기 | 처음 한 번 |
| `02_현재메뉴_넣기.sql` | 지금 사이트의 메뉴 8개를 표에 넣기 | 처음 한 번 (되돌릴 때도) |
| `03_메뉴_수정_예시.sql` | 이름 바꾸기, 숨기기, 순서 바꾸기 등 예시 | 필요할 때 골라서 |

---

## 1단계. 메뉴 표 만들기 (SQL 실행)

1. [supabase.com](https://supabase.com) 에 로그인 → 만든 프로젝트 클릭
2. 왼쪽 메뉴에서 **SQL Editor** 클릭
3. **New query** (또는 `+`) 클릭
4. VS Code에서 `sql/01_메뉴테이블_만들기.sql` 을 열고 `Ctrl + A` → `Ctrl + C`
5. Supabase 입력창에 `Ctrl + V` → 오른쪽 아래 **Run** 클릭
6. 아래에 `Success. No rows returned` 가 나오면 성공

## 2단계. 지금 메뉴 넣기

1. SQL Editor에서 다시 **New query**
2. `sql/02_현재메뉴_넣기.sql` 전체 복사 → 붙여넣기 → **Run**
3. 아래 결과 표에 메뉴 8줄이 보이면 성공
4. 왼쪽 **Table Editor** → `menus` 를 누르면 엑셀처럼 표로도 볼 수 있습니다

## 3단계. 사이트와 Supabase 연결하기

사이트가 Supabase의 메뉴를 읽어 오려면 **주소(URL)** 와 **공개 키** 두 가지가 필요합니다.

1. Supabase 프로젝트 화면 위쪽의 **Connect** 버튼을 누르거나,
   왼쪽 아래 **Project Settings(톱니바퀴)** 로 들어갑니다.
2. 아래 두 값을 찾아 복사합니다.
   - **Project URL** : `https://영문자.supabase.co` 모양
     (Project Settings › **Data API** 또는 Connect 창에 있음)
   - **Publishable key** : `sb_publishable_...` 모양
     (Project Settings › **API Keys**. 예전 프로젝트는 `anon` `public` 키, `eyJ...` 모양)
3. VS Code에서 `js/supabase-config.js` 를 열고 따옴표 안에 붙여넣은 뒤 저장합니다.

```js
const SUPABASE_URL = 'https://abcdefghijkl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_xxxxxxxxxxxx';
```

> ⚠️ **Secret key**(`sb_secret_...`)나 **service_role** 키는 절대 넣지 마세요.
> 그 키는 모든 데이터를 바꿀 수 있는 관리자 열쇠입니다.
> Publishable/anon 키는 공개되어도 괜찮도록 만들어진 키이고,
> 1단계의 보안 설정 덕분에 방문자는 메뉴를 **읽기만** 할 수 있습니다.

4. 사이트(`index.html`)를 새로고침합니다.

### 연결이 잘 됐는지 확인하는 법

1. SQL Editor에서 아래를 실행합니다.
   ```sql
   update public.menus set title = '고객센터 테스트' where menu_key = 'top_support';
   ```
2. 사이트를 새로고침 → 상단 메뉴가 **고객센터 테스트** 로 바뀌면 연결 성공
3. 원래대로: `update public.menus set title = '고객센터' where menu_key = 'top_support';`

안 바뀌면 브라우저에서 `F12` → **Console** 탭에 `[메뉴]` 로 시작하는 안내가 있는지 보세요.
연결이 안 돼도 사이트는 **기본 메뉴로 그대로 동작**하니 걱정하지 않으셔도 됩니다.

---

## 메뉴 바꾸는 두 가지 방법

**방법 A. SQL로 (추천)** — `03_메뉴_수정_예시.sql` 에서 필요한 줄만 복사해 실행

```sql
-- 이름 바꾸기
update public.menus set title = '자주 묻는 질문' where menu_key = 'top_support';
-- 숨기기
update public.menus set is_visible = false where menu_key = 'top_products';
```

**방법 B. 표에서 직접** — Table Editor › `menus` 에서 칸을 더블클릭해 고치고 저장

### 각 칸의 뜻

| 칸 | 뜻 | 예 |
|---|---|---|
| `menu_key` | 메뉴 구분 이름 (바꾸지 않기) | `top_support` |
| `location` | `top` 상단 메뉴 / `home` 홈 카드 | `top` |
| `title` | 화면에 보이는 이름 | `고객센터` |
| `description` | 홈 카드 아래 설명 | `정기 점검 날짜를 정해요` |
| `link` | 누르면 갈 곳 | `#/reserve`, `https://...`, `tel:15880000` |
| `icon` | 홈 카드 아이콘 | `calendar` `box` `doc` `wrench` `phone` `pin` `clock` `check` `send` `alert` |
| `highlight` | 홈 카드 아이콘 강조 | `true` / `false` |
| `sort_order` | 순서, 작을수록 앞 | `10`, `20`, `30` |
| `is_visible` | 보이기 / 숨기기 | `true` / `false` |

사이트 안의 화면 주소: `#/` 처음 화면 · `#/reserve` 점검 예약 · `#/products` 제품 소개 ·
`#/consult` 신규 상담 · `#/support` 고객센터 · `#/mypage` 내 정보 · `#/login` 로그인

---

## 신규 상담 신청을 Supabase에 저장하기

손님이 **신규 상담** 신청서를 보내면 Supabase `consults` 표에 저장되고,
**관리자 화면 › 신규 상담** 탭에서 볼 수 있습니다.
상담 신청에는 이름·연락처가 있어서 **등록된 관리자 계정으로 로그인해야만** 보입니다.

| 파일 | 하는 일 |
|---|---|
| `04_상담신청_테이블_만들기.sql` | 상담 신청 표 + 관리자 명단 + 보안 설정 |
| `05_관리자계정_등록.sql` | 관리자 계정을 명단에 올리기 |

### 순서

1. **SQL Editor**에서 `04_상담신청_테이블_만들기.sql` 실행
2. **관리자 계정 만들기** (SQL 아님)
   왼쪽 **Authentication** › **Users** › **Add user** › **Create new user**
   - 이메일, 비밀번호 입력
   - **Auto Confirm User** 체크 → 만들기
3. `05_관리자계정_등록.sql` 을 열어 `관리자이메일@example.com` 을 2번 이메일로 바꾸고 실행
   → 결과에 이메일이 보이면 등록 완료
4. **아무나 가입하지 못하게 막기 (꼭 하세요)**
   **Authentication** › **Sign In / Providers** 에서 **Allow new users to sign up** 을 끕니다.
   (관리자 명단에 없는 계정은 어차피 상담 신청을 못 보지만, 불필요한 가입을 막는 것이 안전합니다.)
5. `js/supabase-config.js` 에 URL과 키가 들어 있는지 확인 (위 3단계)

### 확인하기

1. 사이트 **신규 상담** 화면에서 시험 신청을 한 건 보냅니다.
2. Supabase **Table Editor** › `consults` 에 한 줄이 생겼는지 봅니다.
3. 사이트 **관리자 화면** (처음 화면 맨 아래 "관리자") › **신규 상담** 탭
   → 2번에서 만든 이메일·비밀번호로 로그인 → 신청 목록이 보이면 성공
4. 상태(대기 → 통화완료 등)와 메모를 바꾸면 바로 Supabase에 저장됩니다.

> 관리자 화면 첫 비밀번호(`0000`)는 시제품용입니다. 상담 신청은 위의 Supabase 관리자 로그인으로
> 따로 보호되지만, 실제 운영 전에는 관리자 화면 전체를 Supabase 로그인으로 바꾸는 것을 권합니다.

---

## (선택) VS Code에서 바로 SQL 실행하기

위 방법(대시보드 SQL Editor에 복사·붙여넣기)이면 충분합니다.
익숙해진 뒤 VS Code 안에서 SQL을 바로 실행하고 싶다면:

1. VS Code 왼쪽 **확장(Extensions)** 에서 `PostgreSQL` 검색 → Microsoft 제작 확장 설치
2. Supabase 프로젝트 화면 위쪽 **Connect** → **Session pooler** 연결 정보 확인
   (Host, Port, Database, User 값)
3. VS Code의 PostgreSQL 확장에서 **새 연결** → 위 값과,
   프로젝트를 만들 때 정한 **데이터베이스 비밀번호** 입력
4. `sql` 폴더의 파일을 열고 확장의 **실행(Run)** 버튼으로 실행

> 데이터베이스 비밀번호는 파일에 적어 두거나 GitHub에 올리지 마세요.
