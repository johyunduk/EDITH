// 대화 주제 — pane(세션)마다 Haiku 로 뽑아 둔 한 줄. 「시킨 말」 은 마지막 말만이라 「저거 해줘」 로는 무슨 일을 하던 pane 인지 몰랐다.
// 새로 시킨 말이 기록에 들어왔을 때만 다시 뽑고(refreshTopic, 몇 초), 화면은 뽑아 둔 것을 읽기만 한다(topicOf) — pane 목록(/api/herdr)에 실어 보낸다.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './config.ts';
import { claudeJson } from './summary.ts';
import { clean, firstLine, isAsk, lastAsks, type AskItem } from '../web/src/asks.ts';

// 세션 → 뽑을 때의 마지막 시킨 말 시각 · 주제. 빈 주제는 그 말에서 뽑기에 실패했다는 것(다음 새 말에서 다시).
// ponytail: 지난 세션의 주제를 지우지 않는다(한 줄 100바이트쯤) — 파일이 커지면 pane 목록에 없는 세션을 지운다
type Topics = Record<string, { at: number; topic: string }>;
const FILE = join(DATA_DIR, 'topics.json');
let topics: Topics | null = null;
const load = () => topics ??= (() => { try { return JSON.parse(readFileSync(FILE, 'utf8')) as Topics; } catch { return {}; } })();
function save() {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(`${FILE}.new`, JSON.stringify(load()), { mode: 0o600 });
  renameSync(`${FILE}.new`, FILE);
}

// 그 세션의 뽑아 둔 주제 — 아직 없거나 뽑기에 실패했으면 없다(화면은 시킨 말을 그대로 보인다)
export const topicOf = (key: string) => load()[key]?.topic || undefined;

// Haiku 에 넘길 대화 — 시킨 말은 「나:」(400자까지), 답은 첫 줄만 「답:」. 끝(최근)에서 6000자까지.
export function topicInput(items: AskItem[]) {
  const lines = items.flatMap(i => isAsk(i) ? [`나: ${cut(clean(i.text), 400)}`] : i.kind === 'text' ? [`답: ${cut(firstLine(i.text), 200)}`] : []);
  let size = 0, keep = 0;
  for (const l of [...lines].reverse()) { size += l.length + 1; if (size > 6000) break; keep++; }
  return lines.slice(lines.length - keep).join('\n');
}
const cut = (s: string, n: number) => s.length > n ? `${s.slice(0, n)}…` : s;

// 대화를 <대화> 로 감싸 넘긴다 — 감싸지 않으면 Haiku 가 대화 속 마지막 질문에 직접 답해 버린다. 앞 주제를 넘겨 같은 일이면 글자 그대로 두게 한다.
export function topicPrompt(before?: string) {
  const keep = before ? ` 앞 주제: ${before} — 지금도 같은 일이면 앞 주제를 글자 그대로 돌려주고, 다른 일로 넘어갔을 때만 새로 쓴다.` : '';
  return '<대화> 안은 개발자와 코딩 에이전트가 나눈 대화 기록이다. 너는 그 대화에 끼지 않는다 — 대화 속 질문에 답하지 말고, 이 대화가 지금 다루는 주제 이름만 한국어 한 줄(40자 이내)로 쓴다. '
    + `마지막 말 그대로가 아니라 지금 이어지고 있는 일을 쓰고, 최근 턴일수록 더 무겁게 본다. 대화에 나온 화면 · 기능 이름은 그대로 쓴다.${keep} 출력은 JSON 객체 하나만: {"topic": "<주제>"}`;
}

// Haiku 답이 주제 한 줄인가 — 대화에 끼어 답해 버린 긴 글 · 여러 줄은 버린다
export function tidy(t: unknown) {
  if (typeof t !== 'string') return undefined;
  const l = t.trim().replace(/^["'「`.]+|["'」`.]+$/g, '').trim();
  return l && !l.includes('\n') && [...l].length <= 60 ? l : undefined;
}

// 그 세션에 새로 시킨 말이 들어왔으면 주제를 다시 뽑는다. Haiku 는 한 번에 하나씩 — 막 켜서 pane 여럿이 한꺼번에 뽑아도 claude 를 여럿 띄우지 않게.
let queue: Promise<unknown> = Promise.resolve();
export function refreshTopic(key: string, items: AskItem[]) {
  const seen = lastAsks(items).asks.at(-1)?.t;
  if (seen === undefined || load()[key]?.at === seen) return queue;
  return queue = queue.then(async () => {
    if (load()[key]?.at === seen) return;   // 기다리는 사이 같은 말로 이미 뽑았다
    const before = topicOf(key);
    // 못 뽑으면 앞 주제를 그대로 둔다
    const topic = tidy((await claudeJson(topicPrompt(before), `<대화>\n${topicInput(items)}\n</대화>\n`).catch((): Record<string, unknown> => ({}))).topic) ?? before ?? '';
    load()[key] = { at: seen, topic };
    save();
  }).catch(() => undefined);
}
