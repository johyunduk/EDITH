# AGENTS.md — EDITH 를 설치하고 고치는 에이전트에게

EDITH 는 herdr 의 Claude Code·Codex·셸 pane 을 브라우저에서 보고 다루는 로컬 화면이다. 받은 사람이 자기 것으로 고쳐 쓰라고 만든 기본판이라,
사용자가 원하는 대로 고치는 것이 일이다. 고치기 전에 [docs/customize.md](docs/customize.md)(구조 지도·흔한 수정 방법)를 읽는다.
화면 쓰는 법은 [docs/guide.md](docs/guide.md). 설치 · 설정을 부탁받으면 바로 아래 「처음 받았을 때」 순서대로 한다.

## 처음 받았을 때 — 설치 · 설정

사람만 할 수 있는 단계(본인 계정으로 브라우저에서 승인하는 일)는 대신 하거나 우회하지 말고, 「」 안의 말 그대로 사용자에게 넘긴 뒤 끝났다고 하면 이어 간다.

1. **템플릿으로 만든 레포인지** — `git remote -v` 가 `johyunduk/EDITH` 가 아니면, `install.sh` · `install.ps1` · `README.md` 의 `johyunduk/EDITH` 를 그 레포 주소로 바꿀지 먼저 묻는다(안 바꾸면 `edith update` 가 원본에서 받는다).
2. **설치** — 레포 폴더에서 `./install.sh`(Windows 는 `.\install.ps1`). Node 24 · herdr · Claude Code · Codex · EDITH(`npm link` → `edith` 명령) · Claude 플러그인 4개를 깔고, 이미 있는 것은 건너뛴다. sudo 를 쓰지 않는다. 막히면 [docs/reference.md](docs/reference.md) 「막힐 때」.
   Windows 에 Git for Windows 가 없으면 → 「https://git-scm.com 에서 Git for Windows 를 깔아 주세요. Claude Code 도 그 Git Bash 를 씁니다.」
3. **로그인 — 사람에게 넘긴다.** 설치가 바꾼 PATH 는 새 터미널부터 잡힌다.
   → 「새 터미널을 열고 `claude` 를 쳐서 Claude 계정으로 로그인해 주세요.」
   → 「Codex 도 쓰신다면 `codex` 를 쳐서 ChatGPT 계정으로 로그인해 주세요. 안 쓰면 건너뛰어도 됩니다.」
4. **실행 · 확인** — 새 터미널에서 `edith`(herdr 서버를 띄우고 열쇠 붙은 주소로 브라우저를 연다). `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4320/` 가 200 이면 떴다. 4320 이 차 있으면 `edith --port <다른 번호>`.
   → 「브라우저 EDITH 왼쪽 「+ 새 워크스페이스」 로 작업 폴더를 고르고, 셸 칸의 Claude 버튼으로 시작하세요.」
5. **선택 설정 — 하나씩 켤지 묻는다.** 묻지 않고 켜지 않는다. 자세한 법은 docs/reference.md 의 그 칸.
   - 폰 연결(밖에서 폰으로 열기) — EDITH 설정 「폰 연결」(「폰에서 쓰기」).
     → 「PC 와 폰에 Tailscale 을 깔고 같은 계정으로 로그인해 주세요.」
     → 「Tailscale 관리 화면 https://login.tailscale.com/admin/dns 맨 아래 HTTPS Certificates 를 켜 주세요.」
     → 「EDITH 설정 → 폰 연결 → 켜기 → 연결 코드 만들기 → 폰 카메라로 QR 을 찍고, 폰에서 홈 화면에 추가해 주세요.」(폰마다 처음 한 번, PC 앞에서)
   - 사용량 칩 — `~/.claude/settings.json` 의 `statusLine` 을 `extras/statusline.sh` 로(jq · bc 필요 — 「사용량 칩」).
   - 다른 기기 열기(SSH 터널) — `edith connect`(「다른 기기의 EDITH 열기」). → 「그 기기의 원격 로그인(SSH)을 켜 주세요. 키 등록 때 그 기기 비밀번호를 한 번 묻습니다.」
   - 배포 탭에 다른 화면 — `~/.config/edith/deploy-board` 에 `http://127.0.0.1:<포트>` 한 줄. 런 화면 「에디터로 열기」 — `~/.config/edith/run-editor` 에 `{id}` 가 든 앱 주소 꼴 한 줄.
6. **끝** — 업데이트는 `edith update`, 새 플러그인 · 도구가 생기면 `edith setup` 이라고 알려 준다.

## 확인 명령

```sh
npm test                    # node --test — src/*.test.ts
npm run typecheck           # 서버(tsc) + 화면(web tsc)
npm --prefix web run build  # 화면 빌드 → web/dist (edith 가 요청마다 디스크에서 읽으니 브라우저 새로 고침이면 반영)
edith --no-open             # 서버 코드를 바꿨으면 다시 켠다 — 화면 머리줄 「새 코드 · 다시 켜기」, 또는 Ctrl+C 뒤 다시
(cd plugins/<mod> && claude plugin test)          # mod(plugins/rc-keepalive·commit-guard·peer-message·answer-order)를 고쳤으면
```

바꾼 뒤에는 typecheck·test 를 통과시키고, 화면을 바꿨으면 build 까지 한다. 로직(분기·파싱·경로 판단)을 더하면 그 옆에 `*.test.ts` 로 확인 하나를 남긴다.

## 지켜야 하는 것

**보안 — 이 화면은 내 터미널에 키를 보낼 수 있다. 아래를 약하게 만드는 수정은 사용자가 위험을 알고 분명히 원할 때만 한다.**

- 서버는 `127.0.0.1` 에만 뜬다(`src/server.ts` 의 `listen`). `0.0.0.0`·외부 공개로 바꾸지 않는다.
- Host 머리가 `127.0.0.1:<포트>`·`localhost:<포트>` 가 아니면 거절한다(DNS rebinding). 포트는 따지지 않는다 — 다른 기기가 SSH 터널로 연다(`src/machines.ts`). 예외는 `~/.config/edith/hosts` 의 이름뿐이다(설정 「폰 연결」 이 이 기기 Tailscale 이름을 더하고 뺀다 — `src/remote.ts`). 그 주소(원격)는 화면 열쇠를 받지 않고 기기 열쇠만 받으며, 폰 연결 켜기 · 끄기 · 연결 코드 · 기기 끊기는 127.0.0.1 화면에서 온 요청만 받는다(`refuse` · `/api/remote`).
- 모든 `/api/` 는 열쇠 쿠키(`edith-<포트>`)가 있어야 한다. 새 API 도 `/api/` 아래에 두면 이 검사를 그대로 탄다 — 검사 앞에 끼워 넣지 않는다.
- 쓰기는 같은 출처의 JSON `POST` 만 받는다(CSRF). CORS 머리를 달지 않는다. `x-frame-options: DENY`·`frame-ancestors 'none'` 을 지우지 않는다.
- 파일을 읽어 주는 API 는 정해 둔 폴더 안만 준다(`realpath` 뒤 경로 확인 — `skillFile`·`taskOutput` 참고). 브라우저가 보낸 경로를 그대로 열지 않는다.
- 프로세스를 띄울 때는 인자 배열로(`sh(cmd, args)`) — 셸 문자열로 이어 붙이지 않는다.
  예외는 공방 명령 노드와 런 단추: `engine.json` · 맨 위 엔진 폴더의 `actions.json`(고르기 · 받은 요청 · 배포 화면 훅 `on: "picks" · "request" · "prep" · "cleanup"`, 산출물 단추 `on: "output"` 포함)에 사용자가 적은 명령을 그대로 셸로 돌린다(`src/runner.ts`). 다른 값(런 입력 · 경로 · 단추에 넣은 글 · 체크한 할 일 · 배포 항목의 레포 · 브랜치 · 산출물 단추 띠에서 고른 것 · 넣은 값)은 그 문자열에 붙이지 않고 환경 변수로 넘긴다.
- 열쇠를 로그·화면·URL 에 남기지 않는다(시작 때 찍는 주소 빼고).

**코드 꼴**

- 서버(`src/`)는 빌드 없이 `node src/cli.ts` 로 돈다(Node 24 type stripping). 지울 수 있는 TypeScript 만 — enum·namespace·생성자 매개변수 속성 금지(`erasableSyntaxOnly`). import 는 `.ts` 확장자까지 쓴다.
- 서버에 런타임 의존성을 넣지 않는다(Node 내장만). 화면(`web/`)은 React·TanStack Query·Tailwind·xterm.js·React Flow(공방 캔버스).
- 둘레 코드와 같게: 짧은 함수, 위에 한두 줄 주석(왜 그렇게 하는지), 한국어 주석. 깨질 수 있는 단순화는 `ponytail:` 주석으로 한계를 적는다.
- herdr 는 읽기는 CLI(`sh('herdr', …)`), 쓰기·구독은 소켓(`api(method, params)`) — 이유는 `src/herdr.ts` 머리 주석. 쓸 수 있는 메서드는 `herdr api schema`.
- macOS·Linux·Windows 를 다 생각한다: 경로는 `node:path`, Windows 는 `\`·대소문자·`.cmd` 가 다르다.

## 고친 뒤

- 사용자에게 바꾼 것과 확인한 것(실행한 명령·결과)을 짧게 알린다. 확인하지 못한 것은 못 했다고 말한다.
- 커밋·push 는 사용자가 하라고 할 때만.
- 일을 마칠 때 이 폴더에 커밋 안 된 고침이 남으면(내 것이 아니어도 `git status` 로 보인 것) 사용자에게 커밋(· push)할지 한 번 묻는다 — 남겨 두면 다른 기기는 못 받고, 다음 `edith update` 와 겹친다.
