# EDITH

Browser console for [herdr](https://herdr.dev) — watch and drive Claude Code and Codex panes from one page.

herdr 로 띄운 Claude Code · Codex · 셸 pane 을 브라우저 한 화면에서 보고 다루는 로컬 화면입니다. 여러 pane 을 한눈에 보고, 답해야 할 곳(승인 대기 · 끝남)으로 바로 갑니다. 받아서 내 것으로 고쳐 쓰라고 만든 기본판(템플릿)입니다.

macOS · Windows 에서 쓰고 있고, Linux(Ubuntu 24.04)는 빈 환경에 새로 설치해 확인했습니다(herdr 0.9.5, Claude Code 2.1.3xx).

## 설치

없는 것만 깔고, 다시 돌려도 됩니다. sudo · 관리자 권한은 쓰지 않습니다. Node · herdr · Claude Code · Codex 와 EDITH, 함께 쓰는 Claude 플러그인을 깝니다.

macOS · Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/johyunduk/EDITH/main/install.sh | bash
```

Windows(PowerShell, [Git for Windows](https://git-scm.com) 가 먼저 있어야 합니다):

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force; irm https://raw.githubusercontent.com/johyunduk/EDITH/main/install.ps1 | iex
```

## 처음 실행

1. **새 터미널을 열고 로그인합니다.** 설치가 바꾼 PATH 는 새 터미널부터 잡힙니다.
   ```sh
   claude    # Claude Code 로그인
   codex     # Codex 로그인 — Codex 를 쓸 때만
   ```
2. **`edith` 를 칩니다.** herdr 서버가 꺼져 있으면 띄우고, 브라우저로 EDITH 를 엽니다. 다음부터는 `edith` 만 치면 됩니다.
3. **왼쪽 「+ 새 워크스페이스」** 로 작업 폴더를 고릅니다. 열린 셸 칸의 **Claude** 버튼으로 Claude 를 띄우고, 아래 입력칸으로 일을 시킵니다.

## 화면에서 하는 일

- **왼쪽 목록** — herdr 의 워크스페이스 · pane 과 상태 점(작업 중 · 승인 대기 · 끝남 · 뒤에서 도는 작업), pane 마다 대화 주제 한 줄.
- **대화 보기** — Claude · Codex 의 대화를 풀어 보여 줍니다. 답은 결론 · 할 일 · 주의 · 확인 못 함 · 커밋을 색 상자로 그립니다.
- **답하기** — 입력칸(`/` 명령 · `@` 파일), 승인 · 선택 질문은 버튼, 파일 첨부. 승인 대기가 되면 브라우저 알림.
- **변경** — 그 pane 폴더의 git 변경과 파일별 AI 요약.
- **빠른 메모** — 왼쪽 위 EDITH 를 누르면 메모 창이 뜹니다.
- **공방 · 런** — 스킬을 이어 작업 흐름(엔진)을 그리고, 노드마다 Claude 를 띄워 차례로 돌립니다.
- **배포** — 안건마다 코드가 커밋에서 운영까지 어디 있는지 단계로 보여 줍니다. 목록은 `edith deploy add <레포 경로> <브랜치>` 로 등록합니다.
- **설정** — 런 동시 수, 화면 테마, 폰 연결(밖에서 폰으로 열기), 아래 플러그인 켜고 끄기.
- **폰** — 폭이 좁으면 홈 · 대화 · 런 · 배포 폰 화면이 뜹니다. 밖에서 쓰려면 PC 에서 설정 → 폰 연결 → 켜기 → 연결 코드 QR 을 폰으로 찍고 홈 화면에 추가합니다(폰마다 처음 한 번 — 준비할 것은 [자세히](docs/reference.md) 「폰에서 쓰기」).

자세한 쓰는 법은 [사용 설명서](docs/guide.md).

## 함께 깔리는 Claude 플러그인

- **answer-order** — Claude 가 답을 결론부터, EDITH 가 색 상자로 그리는 꼴로 쓰게 합니다.
- **answer-cards** — 구성 · 흐름 · 숫자가 결론인 답 끝에 카드 블록을 붙이게 합니다. EDITH 가 카드로 그립니다(설정에서 끔).
- **commit-guard** — Claude 가 `git commit` · `git push` 를 하기 전에 매번 묻습니다(설정에서 끔).
- **peer-message** — Claude 끼리 말을 넘길 때 herdr 대신 `SendMessage` 를 쓰게 합니다(설정에서 끔).
- **rc-keepalive** — 켜 둔 Remote Control 이 끊기면 다시 켭니다.

## 자주 쓰는 명령

```sh
edith                # 화면 열기(herdr 가 꺼져 있으면 띄움)
edith --port 4400    # 다른 포트로(기본 4320)
edith update         # 새 코드 받기 · 화면 빌드 · 다시 켜기
edith setup          # 설치 다시 — 빠진 도구 · 새 플러그인
edith connect        # 다른 기기의 EDITH 를 SSH 터널로 열 수 있게 잇기
edith help           # 전체 명령
```

Ctrl+C 로 EDITH 를 꺼도 herdr 와 그 안의 pane 은 계속 돕니다. Windows 는 `edith update` 뒤 Ctrl+C → `edith` 로 다시 켭니다.

## 내 것으로 만들기

EDITH 는 GitHub **템플릿 레포**입니다. 레포 화면의 **Use this template** 를 누르면 파일만 복사된 내 레포가 새로 생깁니다(커밋 기록은 새로 시작). 원본 변경을 계속 받고 싶으면 Fork 를 씁니다.

1. **Use this template** 로 내 레포를 만듭니다.
2. `install.sh` · `install.ps1` · 이 README 의 `johyunduk/EDITH` 를 내 레포 주소로 바꿉니다.
3. 고치고 싶은 것을 Claude Code · Codex 에게 시킵니다. 구조 · 확인 명령 · 지켜야 할 보안 규칙은 [`AGENTS.md`](AGENTS.md) 에 있습니다.

구조 지도와 흔한 수정, 원본 변경 받기는 [고치기](docs/customize.md).

## 보안

이 화면은 내 터미널에 키를 보낼 수 있습니다.

- 서버는 `127.0.0.1` 에만 뜨고, 열쇠 쿠키가 있어야 열립니다. 열쇠는 `edith` 가 여는 주소에 붙어 있습니다.
- **포트를 밖으로 열지 마세요.** 다른 기기에서 보려면 `edith connect`(SSH 터널)로 엽니다. 폰은 설정 「폰 연결」로 — 내 Tailscale 기기끼리만 닿고, 폰마다 따로 받은 열쇠로만 들어옵니다.
- 공방의 명령 노드와 런 단추는 엔진 파일에 적힌 명령을 그대로 돌립니다. 남이 준 엔진은 읽어 보고 씁니다.

## 더 보기

- [사용 설명서](docs/guide.md) — 화면 하나하나
- [고치기](docs/customize.md) — 내 것으로 고쳐 쓰기
- [자세히](docs/reference.md) — 설치 과정, 막힐 때, 동작 방식, 사용량 칩, 다른 기기 열기, 플러그인 자세히, 보안, 데이터, 개발

## 라이선스

MIT
