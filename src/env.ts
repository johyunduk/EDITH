// 자식 프로세스 환경 허용 목록 — EDITH 가 띄우는 AI · 터미널 쪽 자식(herdr 서버 · claude -p · 받기 충돌 고치기 claude)에 EDITH 환경을 통째로 넘기지 않는다.
// EDITH 를 터미널에서 켜면 셸에 내보낸 열쇠(…_API_KEY · …_TOKEN 등)가 EDITH 환경에 들어오고, 그대로 넘기면 herdr pane 의 Claude 가 `env` 로 볼 수 있다.
// 이름으로 고른 것만 넘긴다. herdr pane 의 로그인 셸은 rc 파일을 다시 읽으므로 거기 적은 것은 이것으로 막지 못한다.
// Windows 는 거꾸로 — pane 의 PowerShell 은 시스템 · 사용자 환경변수를 다시 읽지 않아 허용 목록만 넘기면 JAVA_HOME · SystemDrive 같은 값이 pane 에서 사라진다.
// 그래서 Windows 는 다 넘기고 열쇠처럼 보이는 이름만 뺀다.
// 공방 명령 노드 · 런 단추는 사용자가 적은 명령이라 열쇠가 필요할 수 있어 지금처럼 다 물려준다(runner.ts).

// 그대로 넘기는 이름 — 길 · 집 · 사용자 · 셸 · 임시 폴더 · 말(로캘) · 터미널 · ssh 열쇠고리(git) · Claude · Codex 설정 자리 · docker 자리.
const KEEP = new Set(['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'TMPDIR', 'LANG', 'TERM', 'COLORTERM', 'TERM_PROGRAM', 'SSH_AUTH_SOCK', '__CF_USER_TEXT_ENCODING',
  'CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_CONFIG']);
// 이 앞머리로 시작하는 이름도 넘긴다 — 로캘 · XDG 자리 · EDITH · herdr 의 제 설정.
const KEEP_PREFIX = ['LC_', 'XDG_', 'EDITH_', 'HERDR_'];

// Windows 에서 빼는 이름 — …_KEY · …_API_KEY · …_KEY_ID · TOKEN · SECRET · PASSWORD(PGPASSWORD 도) · …_PWD · CREDENTIAL 이 든 것.
// shortcut: DATABASE_URL 처럼 값 안에 비밀번호를 품은 이름은 못 거른다, 그런 이름이 문제 되면 여기에 더한다.
const SECRET = /(?:^|_)(?:API_?)?KEY(?:_|$)|TOKEN|SECRET|PASSWORD|PASSWD|_PWD$|CREDENTIAL/;

// 넘길 환경 — 허용 목록에 든 것, Windows 는 열쇠처럼 보이지 않는 것까지. 이름은 대문자로 견준다(Windows 는 Path · SystemRoot 처럼 섞어 쓴다).
export function allowedEnv(env: NodeJS.ProcessEnv = process.env, extra: Record<string, string> = {}, win = process.platform === 'win32'): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(env)) {
    const up = k.toUpperCase();
    if (v !== undefined && (KEEP.has(up) || KEEP_PREFIX.some(x => up.startsWith(x)) || (win && !SECRET.test(up)))) out[k] = v;
  }
  return { ...out, ...extra };
}
