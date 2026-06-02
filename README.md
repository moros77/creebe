# UTO Teleprompter (utotele)

유튜브 영상의 영어 자막을 **자연스러운 한국어로 번역**해, 사용자의 **텔레그램 '저장된 메시지'로 자동 전송**하는 Next.js 풀스택 애플리케이션입니다. 외국어 영상으로 학습·정보 수집을 하는 사용자가, 링크 하나로 번역본을 손안의 텔레그램에서 바로 읽을 수 있도록 합니다.

## 동작 흐름 (End-to-End)

1. **Google 로그인** (NextAuth + Prisma Adapter)
2. **텔레그램 연동** — 전화번호로 코드 발급 → 인증(필요 시 2FA) → MTProto 세션 저장
3. **유튜브 URL 입력** → 영상 ID 추출 + 자막/메타데이터 수집
4. **AI 번역** — Google Gemini로 한국어 번역
5. **텔레그램 전송** — 결과를 '저장된 메시지'로 전송(4,000자 단위 분할)
6. **기록 저장** — `TranslationLog`에 원문/번역/전송 이력 영속화

## 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| 프레임워크 | Next.js 15 (App Router), React 19, TypeScript 5 |
| 스타일 | Tailwind CSS 4 |
| 인증 | NextAuth 4 (Google OAuth) |
| 데이터 | Prisma 6 + SQLite |
| 외부 연동 | `youtube-transcript`, Telegram (MTProto), Google Gemini |
| 검증 | Zod |
| 테스트/품질 | Vitest (+ coverage-v8), ESLint 9 |

## 시작하기

```bash
npm install
cp .env.example .env        # 아래 환경 변수 채우기
npx prisma migrate dev      # DB 마이그레이션 + 클라이언트 생성
npm run dev                 # http://localhost:3000
```

### 환경 변수 (`.env.example`)

```
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET=""
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GEMINI_API_KEY=""
TELEGRAM_API_ID=""
TELEGRAM_API_HASH=""
```

> `.env`, `prisma/dev.db`, 생성된 Prisma 클라이언트는 커밋하지 않습니다.

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버(Turbopack) |
| `npm run build` | 프로덕션 빌드 |
| `npm run lint` | ESLint 검사 |
| `npm run test` | Vitest 단위 테스트 |
| `npm run prisma:generate` | Prisma 클라이언트 생성 |
| `npm run ci` | Prisma 생성 → lint → test → build |

## PR 기반 개발

`main`에는 직접 커밋하지 않고 작업 브랜치에서 변경한 뒤 Pull Request로 병합합니다.

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/short-description
npm run ci
git push -u origin feat/short-description
```

GitHub Actions가 PR마다 `npm run ci`를 실행합니다. Dependabot은 매주 월요일 09:00(Asia/Seoul)에 npm 패키지와 GitHub Actions 업데이트 PR을 생성합니다.

자세한 흐름은 [`CONTRIBUTING.md`](./CONTRIBUTING.md)를 참고하세요.

## 아키텍처

- `src/app/api/translate/` — 핵심 라우트: 세션 가드 → Zod 검증 → 자막 추출 → Gemini 번역 → 텔레그램 전송 → 로그 저장
- `src/app/api/telegram/` — `send-code` / `verify` / `status` / `logout`
- `src/lib/` — `youtube.ts`, `gemini.ts`, `telegram.ts`, `translate-helpers.ts` 등 책임별 모듈
- `prisma/schema.prisma` — `User` / `Account` / `Session` / `TelegramSession` / `TelegramLoginAttempt` / `TranslationLog`

## 테스트

```bash
npm run test            # 전체
npm run test -- --coverage
```

핵심 순수 로직(`youtube`, `translate-helpers`)에 단위 테스트가 있으며, 외부 API는 모킹합니다(라이브 Telegram/Gemini 호출 금지).

## 보안 유의사항

- 텔레그램 세션 문자열과 OAuth 토큰은 **계정 탈취급 비밀**이며 전화번호는 PII입니다 — 원문 로깅·응답 노출 금지.
- 유튜브 자막은 **신뢰할 수 없는 입력**으로, LLM 프롬프트 삽입 전 검증/스코핑이 필요합니다(프롬프트 인젝션 표면).

자세한 기여 규약은 [`AGENTS.md`](./AGENTS.md)를 참고하세요.
