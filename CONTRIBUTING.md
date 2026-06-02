# Contributing

이 저장소는 `main` 브랜치를 배포 가능한 기준선으로 두고, 모든 변경은 브랜치와 Pull Request로 검증합니다.

## 기본 흐름

1. 최신 `main`을 받습니다.

   ```bash
   git switch main
   git pull --ff-only origin main
   ```

2. 작업 브랜치를 만듭니다.

   ```bash
   git switch -c feat/short-description
   ```

3. 변경 후 로컬 검증을 실행합니다.

   ```bash
   npm run ci
   ```

4. Conventional Commit 형식으로 커밋합니다.

   ```bash
   git commit -m "feat(scope): short summary"
   ```

5. 브랜치를 푸시하고 PR을 엽니다.

   ```bash
   git push -u origin feat/short-description
   ```

## 브랜치 이름

- `feat/...` - 기능 추가
- `fix/...` - 버그 수정
- `chore/...` - 설정, 의존성, 빌드, 문서성 정리
- `docs/...` - 문서 변경
- `test/...` - 테스트 추가/수정

## PR 기준

- PR 설명에는 변경 요약과 실행한 테스트 명령을 적습니다.
- CI가 통과해야 병합합니다.
- UI 변경은 스크린샷이나 짧은 설명을 첨부합니다.
- 인증, Telegram, 번역 API를 건드릴 때는 보안 체크리스트를 반드시 확인합니다.

## 정기 업데이트

Dependabot이 매주 월요일 09:00(Asia/Seoul)에 npm 패키지와 GitHub Actions 업데이트 PR을 생성합니다. 정기 업데이트 PR도 일반 PR과 동일하게 CI 통과 후 병합합니다.

## 커밋 금지

- `.env`
- `prisma/dev.db`
- `src/generated/prisma`
- OAuth token, Telegram session string, phone number
