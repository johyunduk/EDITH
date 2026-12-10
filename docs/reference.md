# EDITH 자세히

README 에서 뺀 자세한 내용 — 설치 과정, 막힐 때, 동작 방식, 함께 깔리는 Claude 플러그인, 보안, 데이터, 개발. 화면 쓰는 법은 [사용 설명서](guide.md), 고쳐 쓰는 법은 [customize.md](customize.md).

## 실행 · 업데이트

- 이미 떠 있으면 새로 띄우지 않고 브라우저만 엽니다. 브라우저는 열쇠가 붙은 주소로 열리고, 열쇠는 쿠키로 30일 남습니다.
- Ctrl+C 로 EDITH 를 꺼도 herdr 서버와 그 안의 pane 은 계속 돕니다. 터미널에서도 보려면 `herdr` 로 같은 서버에 붙습니다.
- 업데이트: `edith update` — 받고, 화면을 빌드하고, 떠 있는 EDITH 를 같은 터미널에서 새 코드로 다시 켭니다(herdr·pane 은 그대로). 설치 단계(도구·herdr 통합·플러그인)가 바뀌었으면 `edith setup`.
  이 폴더에서 고친 것(커밋 안 된)이 있어도 받습니다 — 잠깐 치워 두고 받은 뒤 다시 얹고, 줄끝만 바뀐 파일은 되돌립니다. 받은 코드와 같은 줄이 겹치면 Claude 가 그 파일만 합치고 타입 검사 · 시험 · 화면 빌드로 확인합니다. 못 합치면 받은 코드 그대로 두고 고친 것은 `git stash` 에 남깁니다(`git stash show -p` · `git stash pop`).
- 서버 코드가 바뀌면(받기·고침) 머리줄에 **새 코드 · 다시 켜기** 가 뜹니다 — 누르면 다시 켜고 화면을 새로 고칩니다. 화면만 새로 빌드됐으면 **새 화면 · 새로 고침**. 다른 기기를 터널로 보고 있으면 그 기기 EDITH 를 다시 켭니다. Windows 는 다시 켜기가 없어 터미널에서 Ctrl+C 뒤 `edith`.
- `edith --no-runs` — 런을 돌리지 않습니다(돌던 런 이어 가기 · 스케줄 · 줄 선 런 꺼내기). 화면의 런 단추(멈춤 · 이어서 · 건너뛰기 · 되돌리기 · 버리기 · 런 단추)는 같은 맥에 떠 있는 Ultron 앱의 실행기로 넘기고(`ultron rpc`, 바꿀 땐 `ULTRON_BIN`), 새 런은 앱에서 시작합니다. 앱의 설정 「폰 연결」 이 이렇게 띄웁니다 — 앱에서 시작한 런을 폰에서 눌러도 TS 판이 가져가지 않게. 그냥 `edith` 로 띄우면 지금처럼 이 EDITH 가 런을 돌립니다.

## 설치 자세히

[`install.sh`](../install.sh)·[`install.ps1`](../install.ps1) 이 하는 일 — 먼저 읽어 보고 돌려도 됩니다:

1. Node 24+ — 없으면 macOS·Linux 는 Homebrew, Homebrew 가 없으면 nvm(`~/.nvm`), Windows 는 winget 으로
2. herdr(Homebrew 또는 `herdr.dev/install.sh`·`.ps1`), Claude Code(`claude.ai/install.sh`·`.ps1`), Codex CLI(`npm i -g @openai/codex`) — 있으면 건너뜀
3. herdr 통합 `herdr integration install claude`·`codex` — 세션 ID 를 herdr 에 알리는 훅(`~/.claude`·`~/.codex`)
4. herdr 스킬(`herdr --skill`) → `~/.agents/skills/herdr`(Codex), `~/.claude/skills/herdr`(Claude — 링크, Windows 는 복사본)
5. Claude Code·herdr 가 깔린 `~/.local/bin` 이 PATH 에 없으면 셸 설정(`~/.zshrc` 등, Windows 는 사용자 PATH)에 넣음
6. EDITH 를 `~/.edith`(또는 `EDITH_DIR`)에 받고 `npm install` → `npm run build` → `npm link`
7. 그 체크아웃을 Claude 플러그인 마켓플레이스로 더하고(`claude plugin marketplace add <체크아웃>`) `rc-keepalive@edith`·`commit-guard@edith`·`peer-message@edith`·`answer-order@edith`·`answer-cards@edith` 설치

`edith` 는 alias 가 아니라 `npm link` 가 npm 전역 bin(macOS·Linux 는 Homebrew·nvm 의 bin, Windows 는 `%APPDATA%\npm`)에 만든 명령입니다. 셸 설정 없이 새 터미널에서 바로 되고, nvm 으로 Node 판을 바꾸면 그 판에서 `edith setup` 을 한 번 돌립니다.

직접 클론했다면 그 폴더에서 `./install.sh`(Windows 는 `.\install.ps1`)를 한 번 돌립니다 — 그 폴더에서 빌드하고 `edith` 를 등록합니다. 스크립트 없이 하려면:

```sh
git clone https://github.com/johyunduk/EDITH.git edith && cd edith
npm install
npm run build        # web/ 화면 빌드 → web/dist
npm link             # edith 명령
edith
```

## 막힐 때

- **`edith`·`claude`·`node` 를 못 찾는다** — 설치 뒤 새 터미널을 열었는지 봅니다(PATH·nvm 은 새 터미널부터). 그래도 없으면 `edith setup`(또는 EDITH 폴더의 `./install.sh`)을 다시 돌립니다.
- **새 맥에서 `git clone` 중 「명령어 라인 개발자 도구」 설치 창이 뜬다** — 설치를 끝내고 설치 한 줄을 다시 돌립니다.
- **Windows 에서 「'powershell.exe' 프로그램을 실행하지 못했습니다. 액세스가 거부되었습니다」** — 보안 프로그램이 새 PowerShell 을 띄우지 못하게 막은 것입니다. 설치 한 줄은 지금 창에서 돌고, herdr·Claude Code 설치만 새 PowerShell 로 띄웁니다. 막히면 설치가 알려 주는 공식 설치 명령(`irm https://herdr.dev/install.ps1 | iex` 등)을 지금 창에서 직접 돌린 뒤 설치 한 줄을 다시 돌립니다.
- **Windows 새 창에서 `edith`·`codex` 가 「이 시스템에서 스크립트를 실행할 수 없으므로」** — npm 이 만든 `.ps1` 명령이 기본 실행 정책에 막힌 것입니다. `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`(관리자 권한 없이, 내 계정에만)를 한 번 돌리거나 `edith.cmd` 로 띄웁니다.
- **「화면이 아직 빌드되지 않았다」** — `edith setup`.
- **「4320 포트를 다른 프로그램이 쓴다」** — `edith --port <다른 번호>`.
- **「herdr 에 닿지 않는다」·「herdr 서버가 10초 안에 뜨지 않았다」** — 터미널에서 `herdr` 를 직접 띄워 보고, `herdr status server` 로 상태를 봅니다.
- **브라우저가 안 열린다** — 터미널에 찍힌 `http://127.0.0.1:4320/?key=…` 주소를 직접 엽니다.
- **「열쇠 없음」** — 터미널에서 `edith` 를 다시 치면 열쇠가 붙은 주소로 열립니다.

## 동작 방식

- **herdr 연결** — 읽기는 `herdr` CLI, 쓰기·이벤트 구독은 herdr 소켓(Windows 는 named pipe — 알려 준 경로 앞에 `\\.\pipe\` 를 붙인 이름). 소켓은 `HERDR_SOCKET_PATH`(herdr pane 안에서 띄우면 있음), 없으면 `herdr status server` 가 알려 주는 경로.
- **대화 기록 찾기** — herdr 통합이 알려 준 세션 ID → 그 pane 의 `claude` 프로세스가 쓰는 `~/.claude/sessions/<pid>.json`(Claude Code 내부 파일, 2.1.x 확인) → 창 제목으로 추측, 순서로 찾습니다. Codex 는 그 pane 의 `codex` 프로세스가 열어 둔 기록 파일(`lsof`), 없으면 herdr 가 알려 준 세션, 그다음 `~/.codex/session_index.jsonl` 의 스레드 이름으로.
- **백그라운드 셸** — 끝 표시·끝남 알림으로 상태를 가리고, `lsof` 가 있으면 끝 표시 없이 죽은 셸도 가립니다(Windows 는 끝 표시로만). 셸·에이전트 모두, pane 의 `claude` 가 다시 뜨기 전에 띄운 것은 끝난 것으로 봅니다.

## 사용량 칩

- **Codex** — 세션 기록(`~/.codex/sessions`)에서 읽어서 따로 할 일이 없습니다.
- **Claude** — Claude Code 상태줄을 화면에서 읽습니다. 상태줄이 아래 꼴이어야 칩이 뜹니다(아니면 칩만 안 뜨고 나머지는 그대로).

  ```
  ✦ <모델> [<effort>]  ·  CONTEXT 45%  ·  DAILY 30% | 2h10m  ·  WEEKLY 12% | 3d4h
  ```

  `extras/statusline.sh`(jq·bc 필요, Windows 는 Git Bash 의 sh 로)가 이 꼴을 찍습니다. `~/.claude/settings.json` 에:

  ```json
  { "statusLine": { "type": "command", "command": "sh ~/.edith/extras/statusline.sh" } }
  ```

## 다른 기기의 EDITH 열기

EDITH 는 그 기기의 herdr 만 봅니다. 집에서 회사 PC 의 herdr·대화·Codex 를 보려면 집 EDITH 사이드 메뉴 아래의 **회사**(기기 이름)를 누릅니다 — 집 EDITH 가 SSH 터널을 열고 회사 EDITH 를 새 탭으로 엽니다. 회사 EDITH 는 그대로 `127.0.0.1` 에만 떠 있고, 밖으로 여는 포트는 없습니다.

처음 한 번:

1. **두 기기를 잇는다** — [Tailscale](https://tailscale.com)(개인 무료)을 두 기기에 깔고 같은 계정으로 로그인합니다. 회사 PC 에 이미 VPN 이 있으면 같이 쓸 수 있는지, 회사 규정에 맞는지 먼저 확인합니다. 집에서 회사 VPN 에 들어갈 수 있으면 그것도 됩니다.
2. **회사 PC 에 SSH 를 켠다** — macOS: 시스템 설정 → 일반 → 공유 → 원격 로그인. Linux: `openssh-server`. Windows 를 열리는 쪽으로 쓰려면 설정 → 선택적 기능에서 OpenSSH 서버를 켜고, 키는 손으로 등록합니다(`edith connect` 의 키 등록은 macOS·Linux 만 — Windows 쪽은 아직 실기기 확인 전).
3. **집 EDITH 사이드 메뉴 아래 「+ 다른 기기 잇기」**(터미널이면 `edith connect`) — Tailscale 에 붙은 기기 목록에서 회사 PC 를 고르고, 그 기기 사용자 이름·EDITH 에 보일 이름(예: 회사)·비밀번호를 넣습니다. 이렇게 합니다:
   - SSH 키가 없으면 `~/.ssh/id_ed25519` 를 만들고, 회사 PC 에 등록합니다 — **회사 PC 비밀번호를 한 번** 씁니다(화면에서 넣은 비밀번호는 ssh 에 넘기고 저장하지 않습니다).
   - `~/.config/edith/machines.json` 에 `{ "회사": "<사용자>@<회사 PC 의 Tailscale 이름>" }` 을 적고, 회사 EDITH 열쇠가 읽히는지 봅니다.
   - Tailscale 없이(회사 VPN 등) 잇는다면 `edith connect 회사 <사용자>@<주소>`. 회사 EDITH 가 다른 포트면 machines.json 에서 `{ "회사": { "ssh": "…", "port": 4400 } }`. 집 쪽 포트는 적은 순서대로 4321, 4322 … 를 씁니다.
4. **회사 PC 에서 EDITH 를 띄워 둔다** — `edith --no-open`(꺼져 있으면 「떠 있지 않다」 고 알려 줍니다).

집 쪽은 그 기기를 열기만 할 거라면 `edith --no-herdr` 로 띄워도 됩니다 — 집 herdr 를 띄우지 않고, 사이드 메뉴의 「다른 기기」 만 씁니다.

못 열면 사유를 알려 줍니다 — 닿지 않음(Tailscale·VPN), 원격 로그인 꺼짐, SSH 키 거절(다시 잇기), 호스트 키 바뀜, 그 기기에 EDITH 열쇠 없음·EDITH 꺼짐.

터널은 집 EDITH 가 꺼질 때 같이 닫힙니다(kill -9 처럼 갑자기 꺼져 남은 터널은 다음에 열 때 그대로 씁니다). 회사 화면의 열쇠는 SSH 로 읽어 주소에 붙였다가 바로 지웁니다(처음 `edith` 가 여는 주소와 같은 방식).

## 폰에서 쓰기

폭이 좁은 화면(640px 이하)에서 열면 폰 화면이 뜹니다 — 아래 탭 **홈 · 대화 · 런 · 배포**, 오른쪽 위 ⚙ 에 공방(PC 전용) · 빠른 메모 · 설정.

- **홈** — 승인(승인 대기 pane · 확인 필요 런)을 맨 위에. 고르기만 하면 되는 질문은 홈에서 바로 고르고, 직접 쓰는 답 · 여럿 고르기는 대화 화면에서. 작업 중 · 끝남 · 뒤에서 수, 도는 런, 다음 배포일.
- **대화** — herdr pane 을 메신저 목록처럼(상태 색 고리 · 대화 주제 · 승인 표시), 찾기와 상태 거르기. 대화 화면은 결론만 펴고 본문 · 할 일 · 주의 · 커밋 · 확인 못 함은 칩을 눌러 펼칩니다. 입력칸 · 승인 단추는 PC 와 같습니다.
- **런** — 진행 막대 목록과 런 하나(단계 세로 줄). 멈춤 · 이어서 · 건너뛰기, 「런 칸 열기」. 그림 · 고치기 · 새 런은 PC 에서.
- **배포** — 배포일별 안건과 커밋 · 올림 · 환경 칸, 누르면 상세. 보기만 하고 올리기 · 머지 · 정리는 PC 에서. 폰은 배포 보드(`deploy-board`) 대신 늘 EDITH 배포 목록을 읽습니다(보드는 PC 의 127.0.0.1 주소라 폰에서 안 열려서).

**밖에서 폰으로 PC 의 EDITH 열기 — 설정 「폰 연결」** — [Tailscale](https://tailscale.com) 의 `serve` 로 내 Tailscale 기기끼리만 HTTPS 로 엽니다(인터넷에는 열리지 않습니다). 명령어는 치지 않습니다.

처음 한 번(EDITH 밖에서):

1. PC 와 폰에 Tailscale 을 깔고 같은 계정으로 로그인합니다.
2. Tailscale 관리 화면(DNS)에서 MagicDNS 와 **HTTPS Certificates** 를 켭니다 — 웹 관리 화면에서만 켤 수 있습니다.

그다음:

1. PC 의 EDITH **설정 → 폰 연결 → 켜기** — EDITH 가 `tailscale serve` 로 이 포트를 `https://<기기 이름>.<tailnet>.ts.net` 에 잇고, 그 이름을 허용 주소(`~/.config/edith/hosts`)에 더합니다. 준비가 안 됐으면(Tailscale 없음 · 로그인 안 함 · HTTPS 꺼짐) 무엇을 할지 그 자리에 알려 줍니다.
2. **연결 코드 만들기** — 코드와 QR 이 뜹니다(5분 · 한 번만 · 틀린 시도 10번이면 버림).
3. 폰(Tailscale 켠 채)으로 QR 을 찍으면 그 폰 열쇠를 받고 바로 열립니다. 공유 → **홈 화면에 추가** 하면 앱처럼 뜹니다.
   - 아이폰은 홈 화면 앱이 사파리와 쿠키를 따로 써서, 앱을 처음 열면 「이 기기 연결」 화면이 뜹니다 — PC 에서 새 코드를 만들어 한 번 더 넣습니다.
4. 연결한 기기는 같은 화면에 보이고 **끊기** 로 바로 막습니다(폰을 잃어버렸을 때 — Tailscale 관리 화면에서도 그 기기를 뺍니다). PC 쪽 로그인은 그대로입니다.

- **끄기** 를 누르면 이 EDITH 를 잇던 `tailscale serve` 를 내리고 허용 주소에서 뺍니다. 443 에 다른 것이 이어져 있으면 건드리지 않고 알립니다.
- 켜기 · 끄기 · 연결 코드 · 끊기는 **PC 화면(127.0.0.1)에서만** 됩니다. 폰에서는 상태만 봅니다 — 폰 하나가 뚫려도 기기를 더 붙이거나 길을 바꾸지 못하게.
- 원격 주소로는 화면 열쇠(`console.key`)를 받지 않고 폰마다 준 기기 열쇠(`~/.config/edith/devices.json`, 600)만 받습니다. 기기 열쇠 쿠키는 1년 · HTTPS 전용(Secure)입니다.
- `tailscale funnel` 은 인터넷 전체에 여는 기능이라 쓰지 않습니다. 앱이 닫혀 있을 때의 알림(푸시)은 아직 없습니다.

## Remote Control 지킴이

Claude Code 의 Remote Control(`/rc`)을 켜 두면 다른 기기의 claude.ai/code·Claude 앱에서 그 세션을 이어 씁니다. 그런데 VPN·네트워크가 바뀌거나 오래 서버에 닿지 못하면 끊긴 채로 남습니다.
[`plugins/rc-keepalive`](../plugins/rc-keepalive) 는 이걸 다시 켜는 Claude Code mod 입니다(EDITH 가 꺼져 있어도 Claude 안에서 돕니다).

- 1분마다 그 세션의 `~/.claude/sessions/<pid>.json` 의 `bridgeSessionId` 를 보고, 켜져 있던 세션이 두 번 연달아 꺼져 있고 일하는 중이 아니면 `/remote-control` 을 보냅니다.
- 처음부터 안 켠 세션, `/rc` 패널에서 직접 끊은 세션, 같은 대화를 다른 터미널이 원격으로 쥔 세션은 두고, 30분에 세 번 다시 켜도 또 끊기면 멈추고 아래 줄에 알립니다.
- Remote Control 이 들어간 알림은 `~/.claude/rc-keepalive.log` 에 남습니다.
- 끄기: `claude plugin disable rc-keepalive@edith`. 설치한 복사본(`~/.claude/plugins/cache/edith/…`)에서 읽으니, 고치면 `plugin.json` 버전을 올리고 `claude plugin update rc-keepalive@edith` 뒤 다음 세션부터(또는 `/reload-plugins`) 반영됩니다. 확인은 `cd plugins/rc-keepalive && claude plugin test`.

## 커밋 지킴이

[`plugins/commit-guard`](../plugins/commit-guard) 는 Claude 가 `git commit`·`git push` 를 하기 전에 매번 묻는 Claude Code mod 입니다.
auto 모드에서는 분류기가 대신 답하고 허용 규칙에 넣어 둔 명령은 묻지 않아서, 커밋·push 가 묻지 않고 나갈 수 있습니다 — 이 mod 는 그보다 앞에서 사람에게 직접 묻습니다.
설치기가 함께 깔고 처음엔 켜져 있습니다. EDITH 「설정」 화면의 **커밋·push 전에 묻기** 로 끄고 켭니다(Claude `/config`, `claude plugin configure commit-guard@edith` 로도).
떠 있는 Claude 세션도 다음 커밋·push 부터 바로 따릅니다. 설치기를 거치지 않은 기기는 직접 깝니다.
Claude Code 는 설치할 때 mod 를 `~/.claude/plugins/cache/edith/commit-guard/<버전>` 에 복사해 두고 거기서 읽습니다 — 레포를 고친 뒤(`plugin.json` 버전을 올리고) `claude plugin update commit-guard@edith` 를 해야 새 버전이 깔리고, 새 세션(또는 `/reload-plugins`)부터 씁니다.

```sh
claude plugin marketplace add <EDITH 체크아웃>   # 체크아웃이 없으면 johyunduk/EDITH
claude plugin install commit-guard@edith
```

- 셸 명령(Bash·PowerShell 등)에 `git commit`·`git push` 가 들어 있으면(`git -C <폴더> push`, `cd x && git commit`, `bash -c "git push"` 도) 질문 창에 「실행」·「막기」 를 묻습니다. EDITH 화면에서는 질문 카드로 답합니다.
- 질문 창은 커밋마다 레포·커밋할 브랜치·제목·파일(이미 staged 된 것과 같은 명령의 `git add` 인자)을, 충돌을 풀고 마무리하는 머지면 「머지 마무리: origin/dev → merge/…」 를, push 는 「push: merge/… → origin/dev」 처럼 무엇을 어디로 보내는지와 인자를 풀어 보이고 아래에 명령 원문(앞 400자)을 붙입니다. 브랜치·staged 파일은 허락 전에 그 레포에서 git 으로 읽기만 합니다(fsmonitor 끔, 2초). 같은 명령에서 정한 변수(`W=…; cd $W`)는 풀고, 그 밖의 변수·`bash -c` 처럼 못 푸는 명령은 원문만, 폴더를 못 읽으면(아직 없는 폴더 등) 그 까닭을 보입니다.
- 「실행」 이면 그 호출은 권한 확인을 다시 묻지 않고 실행하고(설정의 deny 규칙은 그대로), 「막기」·창 닫기·물을 사람이 없는 `claude -p` 는 막습니다.
- 글자로 찾아서 `echo "git push"` 처럼 실행하지 않는 글에도 묻고, git 별칭(`git ci`)·스크립트 안의 커밋은 못 봅니다. Codex 는 해당 없음.
- 끄면 Claude Code 의 보통 권한 확인대로 커밋·push 합니다. 플러그인을 통째로 빼려면 `claude plugin disable commit-guard@edith`. 확인은 `cd plugins/commit-guard && claude plugin test`.

## Claude 끼리는 SendMessage

Claude 가 다른 Claude 세션에 말을 넘길 때 herdr 로 그 입력칸에 치면, 받는 쪽은 그 글을 사용자 지시로 받고 승인 창이 떠 있으면 글자가 키로 먹힙니다.
Claude Code 에는 세션끼리 주고받는 `SendMessage`(대상은 `ListAgents` 로)가 있어서 「다른 에이전트가 보낸 메시지」 로 표시되고 바쁜 세션에는 다음 도구 사이에 들어갑니다.
[`plugins/peer-message`](../plugins/peer-message) 는 Claude 가 이걸 쓰게 하는 mod 입니다. 설치기가 함께 깔고 처음엔 켜져 있습니다(EDITH 「설정」 에서 끕니다).

- Claude 가 `herdr agent prompt`·`pane send-text`·`pane run` 으로 그냥 글을 보내려는데 받는 pane 이 `ListAgents` 에 하나뿐인 Claude 세션이면 막고 `SendMessage({ to: "<그 이름>" })` 를 알려 줍니다. Claude 가 그대로 다시 보냅니다.
- 그대로 두는 것: Codex·셸 pane, `ListAgents` 에 없거나 이름이 겹치는 세션, 슬래시 명령(`/clear` 등)·키 입력·띄우기·화면 읽기. 판단은 규칙으로만 합니다(모델 호출 없음).
- Bash 도구 설명에 고르는 법을 붙여, 처음부터 맞게 고르게 합니다.
- EDITH 대화 화면은 받은 메시지를 왼쪽 점선 말풍선(「<세션> 에게서 받은 메시지」)으로, 보낸 것은 `SendMessage → <세션> · <본문>` 으로 보입니다.
- 받는 pane 은 창 제목(= Claude 세션 이름)으로 `ListAgents` 와 짝짓습니다. 변수에 담은 대상(`$PANE`)·스크립트 안의 herdr 는 보지 못하고 그대로 갑니다.

## 답을 결론부터

[`plugins/answer-order`](../plugins/answer-order) 는 Claude 가 답을 결론부터, `> [!결론]` · `> [!할 일]` · `> [!주의]` · `> [!확인 못 함]` · `> [!커밋]` 태그 인용문으로 쓰게 하는 mod 입니다. EDITH 대화 화면이 이 인용문을 색 상자로 그립니다(터미널 · GitHub 에서는 그냥 인용문). 설치기가 함께 깝니다.

- [`rules.md`](../plugins/answer-order/rules.md) 를 Claude 의 시스템 프롬프트 끝에 붙입니다(모듈 훅 — Windows · macOS 같게, 압축 뒤에도 그대로). 모델 호출은 없습니다.
- 한 세션에서만 그만두려면 Claude 에게 「답순서 꺼」. 통째로 빼려면 `claude plugin disable answer-order@edith`.
- 꼴을 바꾸려면 `rules.md` 를 고치고 `plugin.json` 버전을 올린 뒤 `claude plugin update answer-order@edith` — 새 세션부터 씁니다.

## 답 끝 카드

[`plugins/answer-cards`](../plugins/answer-cards) 는 구성 · 흐름 · 숫자가 결론인 답 끝에 ```` ```a2ui ```` 카드 블록(A2UI v1.0)을 붙이게 하는 mod 입니다. 대화 화면이 그 답을 카드로 그립니다. 설치기가 함께 깔고, 설정 화면 「Claude」 칸의 「답 끝에 카드 붙이기」로 끕니다.

- 카드 규칙([`rules.md`](../plugins/answer-cards/rules.md))과 카탈로그(쓸 수 있는 부품 목록)를 시스템 프롬프트 끝에 붙입니다.
- 카탈로그는 이 기기에 설치된 화면에서 읽습니다 — 브라우저 EDITH 는 `web/dist/a2ui-catalog.md`(정본 `web/public/a2ui-catalog.md`, 빌드가 옮긴다), EDITH 앱은 `EDITH.app` 안. 둘 다 있으면 두 파일에 다 있는 줄만 붙여, 한쪽만 그리는 부품은 쓰지 않습니다. 하나도 없으면 아무것도 붙이지 않습니다.
- 부품을 더하면 `web/src/a2ui.ts` 와 `web/public/a2ui-catalog.md` 를 같이 고칩니다(`src/a2uiCatalog.test.ts` 가 막는다).

## 보안

이 화면은 내 터미널에 키를 보낼 수 있습니다. 열쇠를 가진 사람은 내 계정으로 명령을 돌릴 수 있다는 뜻입니다.

- 서버는 `127.0.0.1` 에만 뜹니다. Host 머리가 `127.0.0.1:<포트>`·`localhost:<포트>` 가 아니면 거절합니다(DNS rebinding). 포트는 따지지 않습니다 — 다른 기기가 SSH 터널(다른 포트)로 열 수 있게. 예외는 `~/.config/edith/hosts` 의 이름뿐이고(설정 「폰 연결」 이 켤 때 더한다 — 위 「폰에서 쓰기」), 그 주소로 온 요청은 폰마다 준 기기 열쇠만 받습니다.
- 모든 `/api` 는 열쇠 쿠키(`edith-<포트>`, `HttpOnly`, `SameSite=Strict`)가 있어야 합니다. 쿠키는 포트마다 따로라 이 기기 EDITH 와 터널로 연 다른 기기 EDITH 가 섞이지 않습니다. 열쇠는 `~/.config/edith/console.key`(600)에 있고, 바꾸려면 지우고 다시 띄웁니다.
- 쓰기는 같은 출처에서 온 JSON `POST` 만 받습니다(CSRF). 화면은 다른 사이트의 틀에 들어가지 않습니다(`frame-ancestors 'none'`). CORS 머리는 달지 않습니다.
- **포트를 밖으로 열지 마세요** — 공개 터널(`tailscale funnel` 등)·리버스 프록시·`0.0.0.0` 포워딩 금지. 다른 기기에서 쓰려면 「다른 기기의 EDITH 열기」(SSH 터널), 폰은 「폰에서 쓰기」(`tailscale serve` — 내 Tailscale 기기끼리만)로.
- 화면이 읽는 것은 내 계정 파일입니다: herdr 상태, `~/.claude`·`~/.codex` 의 세션 기록·스킬, pane 폴더의 git, 공방·런 폴더. EDITH 가 직접 Claude 에 넘기는 것은 AI 요약을 누를 때 `claude -p` 로 보내는 diff(도구·MCP·훅 끄고 실행)와, 런이 그 런의 Claude pane 에 보내는 노드 지시입니다.
- **공방의 명령 노드와 런 단추는 그 엔진 파일(`engine.json`·`actions.json`)에 적힌 명령을 셸로 그대로 돌립니다.** 남이 준 엔진 폴더는 그 파일을 읽어 보고 씁니다.
- 첨부한 파일은 `~/.local/share/edith/uploads`(700/600)에 두고, 7일 지난 것은 다음에 올릴 때 지웁니다.

## 데이터

| 경로 | 내용 |
|---|---|
| `~/.config/edith/console.key` | 화면 열쇠 |
| `~/.config/edith/machines.json` | 다른 기기 목록(이름 → SSH 대상) — 직접 만든다 |
| `~/.config/edith/hosts` | 허용 주소 — 설정 「폰 연결」 이 이 기기 Tailscale 이름을 더하고 뺀다 |
| `~/.config/edith/devices.json` | 폰 연결로 붙인 기기와 기기 열쇠(600) — 설정 「폰 연결」 에서 끊는다 |
| `~/.config/edith/runs.json` | 런 동시 수(설정 화면) |
| `~/.config/edith/run-editor` | 런 화면 「에디터로 열기」 단추가 부를 앱 주소 꼴 한 줄(예: `myeditor://run/{id}`, `{id}` 는 런 번호) — 직접 만든다, 없으면 단추가 없다 |
| `~/.local/share/edith/workshop/` | 공방 — 엔진·체인 폴더(`engine.json`·`actions.json`) |
| `~/.local/share/edith/workshop-runs/` | 런 — 번호마다 엔진 사본·작업 문서(`work/`)·로그 |
| `~/.local/share/edith/requests/` | 받은 요청과 답(`<id>.json`·`<id>.answer.json`) |
| `~/.local/share/edith/summaries.json` | AI 요약 기억(파일 diff 해시별, 최근 2000개) |
| `~/.local/share/edith/uploads/` | 첨부(7일 지나면 지움) |
| `~/.claude/rc-keepalive.log` | Remote Control 지킴이 기록(최근 200줄) |

## 개발

```sh
npm test             # node --test
npm run typecheck    # 서버 + 화면
npm --prefix web run dev   # 화면 개발(Vite) — edith --no-open 을 띄운 채, /api 는 4320 으로 넘김
```

규칙·구조는 [`AGENTS.md`](../AGENTS.md)·[docs/customize.md](customize.md).

- 서버 `src/`(Node 내장만), 화면 `web/`(React·Vite·Tailwind·xterm.js).
- TypeScript 는 지울 수 있는 문법만 씁니다 — enum·namespace·생성자 매개변수 속성 금지(`erasableSyntaxOnly`).
