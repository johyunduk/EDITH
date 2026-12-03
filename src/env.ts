// 자식 프로세스 환경 허용 목록 — EDITH 가 띄우는 AI · 터미널 쪽 자식(herdr 서버 · claude -p · 받기 충돌 고치기 claude)에 EDITH 환경을 통째로 넘기지 않는다.
// EDITH 를 터미널에서 켜면 셸에 내보낸 열쇠(…_API_KEY · …_TOKEN 등)가 EDITH 환경에 들어오고, 그대로 넘기면 herdr pane 의 Claude 가 `env` 로 볼 수 있다.
// 이름으로 고른 것만 넘긴다. herdr pane 의 로그인 셸은 rc 파일을 다시 읽으므로 거기 적은 것은 이것으로 막지 못한다.
// 공방 명령 노드 · 런 단추는 사용자가 적은 명령이라 열쇠가 필요할 수 있어 지금처럼 다 물려준다(runner.ts).

// 그대로 넘기는 이름 — 길 · 집 · 사용자 · 셸 · 임시 폴더 · 말(로캘) · 터미널 · ssh 열쇠고리(git) · Claude · Codex 설정 자리 · docker 자리, Windows 가 돌려면 있어야 하는 것.
const KEEP = new Set(['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'TMPDIR', 'LANG', 'TERM', 'COLORTERM', 'TERM_PROGRAM', 'SSH_AUTH_SOCK', '__CF_USER_TEXT_ENCODING',
  'CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_CONFIG',
  'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'PATHEXT', 'TEMP', 'TMP', 'USERPROFILE', 'USERNAME', 'APPDATA', 'LOCALAPPDATA', 'PROGRAMDATA', 'PROGRAMFILES', 'HOMEDRIVE', 'HOMEPATH']);
// 이 앞머리로 시작하는 이름도 넘긴다 — 로캘 · XDG 자리 · EDITH · herdr 의 제 설정.
const KEEP_PREFIX = ['LC_', 'XDG_', 'EDITH_', 'HERDR_'];

// 넘길 환경 — 허용 목록에 든 것만. 이름은 대문자로 견준다(Windows 는 Path · SystemRoot 처럼 섞어 쓴다).
export function allowedEnv(env: NodeJS.ProcessEnv = process.env, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(env)) {
    const up = k.toUpperCase();
    if (v !== undefined && (KEEP.has(up) || KEEP_PREFIX.some(x => up.startsWith(x)))) out[k] = v;
  }
  return { ...out, ...extra };
}
