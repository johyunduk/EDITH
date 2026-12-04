// 폰 화면(web/src/mobile)이 서버 응답에서 고르는 것 — 주소 · 승인 목록 · 런 차례 · 배포 카드. React 없이 시험한다(src/mobile.test.ts).
import type { HPane } from '../api.ts';

// 서버 응답 중 폰 화면이 쓰는 칸만(전체 모양은 Runs.tsx · Deploy.tsx)
export type RunItem = { id: number; name: string; state: string; created: number; total: number; done: number; tag?: string; title?: string; reason?: string };
export type DeployItem = {
  id: string; repo: string; branch: string; tag?: string; ticket?: string; agenda?: string; notes: string[]; date?: string; done?: string;
  tasks: { env: string; text: string; done: boolean }[];
  state?: { empty?: boolean; pushed?: boolean; envs: { state?: string }[] };
  runs?: { id: number; state: string }[];
};
export type DeployBoard = { envs: { name: string; ref: string }[]; items: DeployItem[] };

// 폰 주소 — 데스크톱과 같은 #/… 를 쓴다(알림 · 링크가 그대로 맞는 화면으로). 빈 주소는 홈, 폰에 없는 화면(공방 · 스킬 · 오늘)은 「PC 에서」 안내
export type PhoneTab = 'home' | 'chats' | 'runs' | 'deploy';
export type PhoneRoute = { tab: PhoneTab; screen?: 'chat' | 'run' | 'approvals' | 'settings' | 'pc'; id?: string };
export function phoneRoute(hash: string): PhoneRoute {
  let h = hash;
  try { h = decodeURIComponent(hash); } catch { /* 깨진 % 는 그대로 */ }
  const pane = h.match(/^#\/herdr\/(.+)/), run = h.match(/^#\/runs\/(\d+)/);
  if (pane) return { tab: 'chats', screen: 'chat', id: pane[1] };
  if (h.startsWith('#/herdr')) return { tab: 'chats' };
  if (run) return { tab: 'runs', screen: 'run', id: run[1] };
  if (h.startsWith('#/runs')) return { tab: 'runs' };
  if (h.startsWith('#/deploy') || h.startsWith('#/results')) return { tab: 'deploy' };
  if (h.startsWith('#/approvals')) return { tab: 'home', screen: 'approvals' };
  if (h.startsWith('#/settings')) return { tab: 'home', screen: 'settings' };
  if (/^#\/(workshop|skills|today)/.test(h)) return { tab: 'home', screen: 'pc' };
  return { tab: 'home' };
}

// 승인 — 승인 대기 pane(main · master 푸시를 앞에), 그다음 사람 확인을 기다리는 런(확인 필요)
export type Approval = { kind: 'pane'; pane: HPane } | { kind: 'run'; run: RunItem };
export function approvals(panes: HPane[], runs: RunItem[]): Approval[] {
  const blocked = panes.filter(p => p.status === 'blocked').sort((a, b) => Number(!!b.push) - Number(!!a.push));
  return [...blocked.map(pane => ({ kind: 'pane' as const, pane })), ...runs.filter(r => r.state === 'check').map(run => ({ kind: 'run' as const, run }))];
}

// 런 차례 — 확인 필요 · 도는 중 · 대기 · 멈춤 · 끝(최근 doneMax 개만), 같은 상태는 최근 것부터. 버린 런은 뺀다
const RUN_ORDER: Record<string, number> = { check: 0, running: 1, queued: 2, stopped: 3, done: 4 };
export function phoneRuns(list: RunItem[], doneMax = 10): RunItem[] {
  let done = 0;
  return list.filter(r => r.state !== 'dropped')
    .sort((a, b) => (RUN_ORDER[a.state] ?? 9) - (RUN_ORDER[b.state] ?? 9) || b.created - a.created)
    .filter(r => r.state !== 'done' || done++ < doneMax);
}
export const runPct = (r: RunItem) => r.total ? Math.round(r.done / r.total * 100) : 0;

// 배포 카드 — 안건(없으면 레포 · 브랜치)마다 하나. 칸은 커밋 · 올림 · 환경들, 카드는 가장 뒤처진 레포를 보인다
export type DeployCard = { key: string; name: string; ticket?: string; date?: string; items: DeployItem[]; marks: boolean[]; next?: string; left: number; running: boolean };
const reached = (s?: string) => s === 'in' || s === 'content';
export function marksOf(x: DeployItem, envs: number): boolean[] {
  return [!!x.state && !x.state.empty, !!x.state?.pushed, ...Array.from({ length: envs }, (_, i) => reached(x.state?.envs[i]?.state))];
}
const progress = (m: boolean[]) => { const i = m.indexOf(false); return i < 0 ? m.length : i; };
export function deployCards(b: DeployBoard): DeployCard[] {
  const names = ['커밋', '올림', ...b.envs.map(e => e.name)], groups = new Map<string, DeployItem[]>();
  for (const x of b.items) if (!x.done) {
    const k = x.agenda || x.tag || `${x.repo}\0${x.branch}`;
    groups.set(k, [...(groups.get(k) ?? []), x]);
  }
  return [...groups].map(([key, items]) => {
    const all = items.map(x => marksOf(x, b.envs.length)), marks = all.reduce((a, m) => progress(m) < progress(a) ? m : a);
    return {
      key, items, marks, next: names[progress(marks)],
      name: items[0].tag || items[0].agenda || items[0].branch, ticket: items.map(x => x.ticket || x.agenda).find(Boolean), date: items.map(x => x.date).find(Boolean),
      left: items.reduce((n, x) => n + x.tasks.filter(t => !t.done).length, 0),
      running: items.some(x => x.runs?.some(r => r.state !== 'done' && r.state !== 'dropped')),
    };
  }).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999') || a.name.localeCompare(b.name));
}

// 배포일 묶음 — 「12/09 (화) 배포」, 날짜 없는 것은 맨 뒤 「날짜 없음」
const WD = ['일', '월', '화', '수', '목', '금', '토'], p2 = (n: number) => String(n).padStart(2, '0');
export function dayLabel(ymd: string) { const d = new Date(`${ymd}T00:00`); return `${p2(d.getMonth() + 1)}/${p2(d.getDate())} (${WD[d.getDay()]})`; }
export function deployDays(cards: DeployCard[]): { label: string; cards: DeployCard[] }[] {
  const out: { label: string; cards: DeployCard[] }[] = [];
  for (const c of cards) {
    const label = c.date ? `${dayLabel(c.date)} 배포` : '날짜 없음';
    const g = out.find(x => x.label === label);
    if (g) g.cards.push(c); else out.push({ label, cards: [c] });
  }
  return out;
}
