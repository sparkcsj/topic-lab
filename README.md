# 주제 설계소

PRD v1.1의 14장 **1-A 로컬 모드**와 **1-B 정식 버전**을 구현했습니다. 설정값 하나로 두 방식을 바꿉니다.

| 방식 | `NEXT_PUBLIC_APP_MODE` | 로그인 | 저장 | 교사 화면 |
| --- | --- | --- | --- | --- |
| 로컬 모드 (1-A) | 비워 두거나 `local` | 없음 | 학생 브라우저 | 없음 |
| 정식 버전 (1-B) | `server` | 학교 구글 계정 | Supabase DB | 현황표, 학생 상세·보완요청, 수강반 관리 |

학교 승인이 늦으면 로컬 모드로 수업하고, 승인되면 설정값만 `server`로 바꿔 다시 배포하면 됩니다.

## 학생 화면

| PRD | 주소 | 내용 |
| --- | --- | --- |
| S-01 | `/login` | 학교 구글 계정 로그인 (정식 버전) |
| S-02 | `/join` (정식) · `/start` (로컬) | 개인정보 안내, 참여 코드·번호·닉네임 |
| S-03 | `/home` | 진행도, 지금 할 일, [이어서 하기], 배지, 백업 저장/불러오기, 기록 지우기 |
| S-04 | `/showcase` | 우수 사례 (과목·계열·산출물 필터) |
| S-05 | `/interests` | 계열·산출물·역량 고르기 |
| S-06 | `/recommend` | 5장 규칙 추천, 이 주제로/조금 바꿔서/직접 입력, 다른 추천 보기 |
| S-07 | `/wizard/question`, `/wizard/data`, `/wizard/method` | 마법사 3단계, 제미나이 프롬프트 복사, AI 활용 체크, 수정 이력 |
| S-08 | `/checklist` | 10문항, 🟢🟡🔴 판정, "아니오" 문항별 도움말과 이동 링크 |
| S-09 | `/plan` | 선정 동기, 주차별 계획, A4 1쪽 계획서, PDF 저장/인쇄, 제출 |

## 교사 화면 (정식 버전)

| PRD | 주소 | 내용 |
| --- | --- | --- |
| T-01 | `/teacher` | 수강반별 현황표: 번호·닉네임·주제·상태·진행도·체크리스트·최근 활동·🙋, 필터·정렬 |
| T-02 | `/teacher/student/…` | 계획서·마법사·체크리스트·수정 이력 보기, 보완요청, 계획서 다시 열기, 수강반·번호·닉네임 변경, 가입 초기화 |
| T-09 | `/teacher/settings` | 수강반 만들기, 참여 코드(크게 보기·재발급), 가입 마감, 학기 이름·제작 기간(주) |

## 내 컴퓨터에서 실행하기

1. [Node.js](https://nodejs.org) LTS 버전을 설치합니다.
2. 이 폴더에서 터미널(명령 프롬프트)을 열고:
   ```
   npm install
   npm run dev
   ```
3. 브라우저에서 http://localhost:3000 을 엽니다.

## 테스트

```
npm test
```
추천 규칙(5.4 표의 후보 수 17/30/34, 20/37/46), 체크리스트 판정, 수정 이력, 프롬프트에 닉네임이 안 들어가는지, 학생이 상태·판정을 조작할 수 없는지 확인합니다.

### 연습 모드로 정식 버전 시험하기 (구글·Supabase 없이)

```
# .env.local 파일
NEXT_PUBLIC_APP_MODE=server
DEMO_MODE=true
SESSION_SECRET=아무거나32자이상길게아무거나32자이상길게
```
`npm run dev` 후 로그인 화면의 **교사로 들어가기 / 학생으로 들어가기** 버튼으로 시험합니다. 참여 코드 `TEST01`인 테스트반이 미리 있습니다.
기록은 서버를 끄면 사라지고, Vercel에서는 연습 모드가 켜지지 않습니다.

## 인터넷에 올리기 (Vercel, 무료)

1. 이 폴더를 GitHub 저장소에 올립니다.
2. https://vercel.com 에 GitHub 계정으로 가입 → **Add New → Project** → 저장소 선택 → **Deploy**.
3. 1~2분 뒤 나오는 주소(예: `https://jujae-xxx.vercel.app`)를 학생에게 QR코드로 보여 줍니다.

로컬 모드는 환경변수 없이 이대로 됩니다. 함수 지역은 `vercel.json`에 서울(`icn1`)로 정해 두었습니다.

## 정식 버전 준비 (PRD 7.5 순서)

### ① Supabase (DB)
1. https://supabase.com → New project. **Region: Northeast Asia (Seoul)**. 비밀번호는 따로 적어 둡니다.
2. 왼쪽 **SQL Editor → New query** → `supabase/schema.sql` 내용을 전부 붙여 넣고 **Run**.
3. **Project Settings → API Keys**에서 secret 키(`sb_secret_…`) 또는 legacy `service_role` 키를 복사 → `SUPABASE_SERVICE_ROLE_KEY`.
   **Project Settings → Data API**(또는 API)의 Project URL → `SUPABASE_URL`.
   이 키는 DB를 마음대로 여는 열쇠라 절대 학생·GitHub에 보이면 안 됩니다.

### ② Google 로그인
1. 학교 구글 계정으로 https://console.cloud.google.com → 새 프로젝트.
2. **Google 인증 플랫폼(Google Auth Platform) → 시작하기**: 앱 이름 `주제 설계소`, 대상 **내부**(안 되면 외부).
3. **클라이언트 → 클라이언트 만들기 → 웹 애플리케이션**.
   **승인된 JavaScript 원본**에 Vercel 주소(`https://….vercel.app`)와 `http://localhost:3000`을 추가.
4. 만들어진 **클라이언트 ID** → `GOOGLE_CLIENT_ID`.
5. 학교 구글 관리자에게 PRD 7.4 문안으로 허용을 요청합니다 (수업 이틀 전까지).

### ③ 비밀값 2개 만들기
터미널에서 두 번 실행해 나온 값을 각각 `ID_HASH_SECRET`, `SESSION_SECRET`에 넣습니다.
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
`ID_HASH_SECRET`은 바꾸면 모든 학생이 다시 가입해야 하므로 학교 드라이브 등에 따로 적어 둡니다.

### ④ Vercel 환경변수
Vercel 프로젝트 → **Settings → Environment Variables**에 `.env.example`의 값을 넣고 → **Deployments → Redeploy**.
`NEXT_PUBLIC_APP_MODE=server`를 넣어야 정식 버전이 됩니다.

### ⑤ 시범 운영 (12.2 점검표)
- [ ] 교사 계정으로 로그인 → `/teacher/settings`에서 수강반 만들기
- [ ] 테스트 학생 2명 가입 → 계획서 제출 → 교사 보완요청 → 학생 재제출
- [ ] 개인 gmail 계정은 "학교 계정으로 다시 로그인해 주세요"로 거부
- [ ] 쿠키를 지우거나 3시간 뒤에는 로그인 화면으로
- [ ] 브라우저에서 anon(publishable) 키로 `students` 표를 조회하면 빈 결과나 오류 (RLS 정책 없음)
- [ ] Supabase 표 어디에도 이메일·이름 열이 없음
- [ ] 수업 전날 Supabase 프로젝트가 일시정지(Paused) 상태가 아닌지 확인

### 가입 문제 해결
- **"이미 가입된 번호입니다"**: 다른 학생이 번호를 잘못 골랐다면 그 학생의 상세 → 학생 관리에서 번호를 바로잡습니다.
- **학생 계정이 바뀜**: 학생 상세 → 학생 관리 → **가입 초기화**. 학생이 같은 번호로 다시 가입하면 기록을 이어받습니다.

## 고칠 수 있는 설정 (선택)

Vercel의 **Settings → Environment Variables** 또는 `.env.local` 파일에 넣습니다.

| 이름 | 기본값 | 뜻 |
| --- | --- | --- |
| `NEXT_PUBLIC_WEEKS` | 8 | 로컬 모드의 제작 기간 주 수 (정식 버전은 교사 설정 화면에서) |
| `NEXT_PUBLIC_GEMINI_ENABLED` | true | `false`면 복사 버튼 대신 "선생님께 질문하기" |
| `NEXT_PUBLIC_SCHOOL_YEAR` | 올해 | 개인정보 안내의 보관 학년도 |
| `NEXT_PUBLIC_PRIVACY_CONTACT` | 담당 선생님 | 개인정보 안내의 문의처 |

## 주제 은행·우수 사례 고치기

`data/topic_bank.csv`, `data/showcases.csv`를 엑셀로 고쳐 저장하면 됩니다 (엑셀 한글 인코딩도 읽습니다).
- 계열: 공학, 자연·의약, 경영·경제, 인문·사회, 교육, 예체능
- 산출물: 보고서, 시각화, 웹앱, AI
- 역량: 엑셀, 기초, 심화 / 과목: 정보, 데이터과학, 공통
- 여러 개는 쉼표로 (`"공학, 교육"`). 숨기려면 `is_hidden`에 `Y`.
- `search_words`: ② 데이터 단계에서 학생에게 보여 줄 검색어. 직접 모으는 주제는 `(익명 설문)`처럼 괄호로 적어요.
- `data_columns`: 필요한 항목(열) 예시. [이 주제로 시작]을 누르면 ② 단계에 미리 채워져요.
- 데이터 사이트 목록과 찾는 순서는 `lib/dataGuide.ts`에 있어요.

값이 틀리면 `npm run dev`/`npm run build` 때 몇 번째 줄이 틀렸는지 알려 줍니다. 고친 뒤 `npm test`로 후보 수를 다시 셉니다.

## 폴더 구조

```
app/            화면
components/     화면 조각 (마법사, 제미나이 박스, 계획서 양식)
lib/store/      저장 인터페이스 (local.ts = 로컬 모드, server.ts = 정식 버전)
lib/server/     서버 전용: 로그인 확인·세션 쿠키·DB(repo/supabase.ts, 연습용 repo/memory.ts)·저장 검사(rules.ts)
app/api/        서버 API (로그인, 가입, 내 기록, 교사용)
supabase/schema.sql  DB 표 만들기 SQL
lib/recommend.ts  5장 추천 규칙
lib/checklist.ts  8장 판정 규칙
lib/progress.ts   11장 진행도·배지
lib/actions.ts    상태값·수정 이력 규칙
lib/ai/           6장 프롬프트 (AI_MODE 확장 자리)
data/             주제 은행, 우수 사례 CSV
tests/            자동 테스트
```
