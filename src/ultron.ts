// 런을 Ultron 앱(Rust 실행기)이 돌리는 EDITH — `edith --no-runs`(앱 설정 「폰 연결」 이 띄운다).
// 이 EDITH 는 런을 직접 움직이지 않는다: 줄 선 런을 꺼내지 않고(runner.ts startQueued), 화면의 런 단추는 앱이 원격 모드에 여는 길(`ultron rpc` → 떠 있는 앱의 실행기)로 넘긴다.
// 둘이 같은 run.json 을 쥐면 서로 덮어쓰고, 앱에서 시작한 런이 TS 판으로 돌게 된다. 그냥 `edith` 로 띄우면(브라우저 EDITH 만 쓰는 사람) 지금처럼 이 EDITH 가 돌린다.
import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

export let runsElsewhere = false;
export const handOffRuns = () => { runsElsewhere = true; };

// 앱 실행기의 Action(serde enum) 꼴 — 멈춤 · 이어서 · 건너뛰기 · 되돌리기 · 버림
export function appAction(op: string, key: unknown, reason: unknown): unknown {
  const k = typeof key === 'string' ? key : '';
  if (op === 'stop') return 'Stop';
  if (op === 'resume') return 'Resume';
  if (op === 'skip') return { Skip: k };
  if (op === 'rewind') return { Rewind: k };
  if (op === 'drop') return { Drop: typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 300) : '버림' };
  throw new Error(`앱에 넘길 수 없는 런 단추 — ${op}`);
}

// `ultron rpc` 한 번 — 입력 한 줄 {"fn","args"}, 답 한 줄 {"ok"} | {"error"}. 앱 함수가 Result 면 ok 안에 {"Ok"} | {"Err"} 로 온다
export const toUltron = (fn: string, args: unknown[], bin = process.env.ULTRON_BIN ?? join(homedir(), 'Gada/ultron/target/release/ultron')) => new Promise<unknown>((ok, no) => {
  const child = execFile(bin, ['rpc'], { timeout: 60_000 }, (e, out, err) => {
    let said: { ok?: unknown; error?: unknown };
    try { said = JSON.parse(out); } catch { return no(new Error(`Ultron 앱에 넘기지 못했다 — ${e?.message ?? (err.trim().split('\n').pop() || '답 없음')}`)); }
    if (typeof said.error === 'string') return no(new Error(said.error));
    const r = said.ok as { Ok?: unknown; Err?: unknown } | null;
    if (r && typeof r === 'object' && 'Err' in r) return no(new Error(String(r.Err)));
    ok(r && typeof r === 'object' && 'Ok' in r ? r.Ok : r);
  });
  child.stdin?.end(`${JSON.stringify({ fn, args })}\n`);
});
