// 에이전트 pane 본문 — Claude·Codex 대화(세션 기록), 기록에 아직 없는 지금 화면(진행·질문). useScreen 은 입력칸도 쓴다.
import { Fragment, memo, useEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { get, type HPane } from './api.ts';
import { Empty, Icon } from './ui.tsx';
import { Answer, hasCard } from './Answer.tsx';
import { answerOf, asideRows, cardRect, type Rect } from './talk.ts';
import { Ansi } from './ansi.tsx';
import { guardCard, mainPush, parseMenu, warnAsk, type Menu } from './screenMenu.ts';
import { Kind, WARN } from './herdrUi.tsx';
import { AskBand, useAsksOpen } from './Asks.tsx';

type Item = { t: number; kind: 'user' | 'peer' | 'text' | 'tool' | 'out'; text: string; from?: string; result?: string; error?: boolean; blocked?: boolean; at?: number };

// 도구 줄(Bash·Write…) 보기 — 모든 pane 이 같이 쓰고, 새로 고침해도 남게 저장한다. 기본은 꺼짐.
let tools = (() => { try { return localStorage.getItem('edith.chat.tools') === 'on'; } catch { return false; } })();
const toolSubs = new Set<() => void>();
export function useTools(): [boolean, () => void] {
  const on = useSyncExternalStore(f => { toolSubs.add(f); return () => toolSubs.delete(f); }, () => tools);
  return [on, () => { tools = !tools; try { localStorage.setItem('edith.chat.tools', tools ? 'on' : 'off'); } catch { /* 저장 안 됨 */ } toolSubs.forEach(f => f()); }];
}
export const WRENCH = <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />;   // lucide wrench

// 지금 화면 아래쪽(기록에 아직 없는 화면) — 작업 중이면 진행 부분, 입력칸이 안 보이면 질문·메뉴. 대화 칸과 입력칸이 같이 쓴다.
// raw 는 터미널 색 그대로(진행 부분 그리기), lines 는 색을 뺀 글(읽기·찾기).
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g;
// 상태가 바뀌면(작업 중 → 끝남·승인 대기 등) 바로 다시 읽는다 — 상태는 herdr 이벤트로 곧바로 오는데, 주기 읽기(끝나면 5초)를
// 기다리면 완료 알림 뒤 마지막 답이 늦게 뜬다. 기록 파일이 상태보다 조금 늦게 써질 수 있어 1초 뒤 한 번 더.
function useRefetchOn(status: string | null, refetch: () => unknown) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }   // 처음엔 어차피 읽는다
    void refetch();
    const t = setTimeout(() => void refetch(), 1000);
    return () => clearTimeout(t);
  }, [status]);   // eslint-disable-line react-hooks/exhaustive-deps -- refetch 는 바뀌지 않는다
}

export function useScreen(p: HPane) {
  const agent = p.agent === 'claude' || p.agent === 'codex';
  const q = useQuery({
    queryKey: ['live', p.id], queryFn: () => get<{ lines: string[]; input: boolean }>(`/api/herdr/panes/${p.id}/live`),
    refetchInterval: p.status === 'working' ? 700 : p.status === 'blocked' ? 1000 : 2000, enabled: agent,
  });
  useRefetchOn(p.status, q.refetch);
  const raw = q.data?.lines ?? [], lines = raw.map(l => l.replace(ANSI, '').trimEnd());
  const menu = q.data && !q.data.input ? parseMenu(lines) : null;
  return { raw, lines, input: q.data?.input ?? true, menu };
}

// 위로 올려 읽던 중에 보낸 말 — pane 마다, 이 화면에서만 기억한다(새로 고치면 잊는다).
// float: 떠 있는 답 카드가 보이는 질문(보낼 때 끝 항목 자리 at). asides: 카드로 답을 본 곁 질문(보낼 때 자리 → 펴 뒀나) — 맨 아래에서 그 문답을 한 줄로 접는다.
// marks: 곁 질문을 보낸 순간 화면에 보이던 범위(맨 위가 걸친 항목 열쇠, 그 항목 맨 위에서 범위까지 · 범위 높이 px) — 긴 답 왼쪽에 세로 막대로 그린다.
type Mark = { after: number; key: string; dy: number; h: number };
type Talk = { float?: number; asides: Map<number, boolean>; marks: Mark[] };
const talks = new Map<string, Talk>();
const talkOf = (id: string) => { let t = talks.get(id); if (!t) talks.set(id, t = { asides: new Map(), marks: [] }); return t; };
// 입력칸이 보낼 때 알린다(Prompt.tsx) — 대화 칸이 위로 올라가 있으면 답을 떠 있는 카드로 보인다
export const SENT_EVENT = 'edith:sent';

// 항목 열쇠 — 한 줄(at)에서 나온 항목은 차례를 붙인다. 다시 받아도 · 앞을 이어 받아도 같은 항목은 같은 열쇠.
const keysOf = (items: Item[]) => { const n = new Map<number, number>(); return items.map(i => { const k = n.get(i.at ?? -1) ?? 0; n.set(i.at ?? -1, k + 1); return `${i.at ?? 'x'}.${k}`; }); };
const first = (s: string) => s.split('\n').find(l => l.trim()) ?? '';
const CIRCLE = <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />;   // lucide message-circle
const DOWN = <><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>;
const UP = <><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></>;

// 대화 — 서버가 끝쪽(최근)만 주고, 맨 위로 올리거나 「이전 대화 더 보기」 를 누르면 그 앞을 이어 받아 위에 붙인다(보던 자리는 그대로).
type ChatPage = { file: string | null; items: Item[]; more: boolean };
export function Chat({ p }: { p: HPane }) {
  const { data, error, refetch } = useQuery({
    queryKey: ['chat', p.id], queryFn: () => get<ChatPage>(`/api/herdr/panes/${p.id}/chat`),
    refetchInterval: p.status === 'working' ? 1500 : 5000,
  });
  useRefetchOn(p.status, refetch);
  const screen = useScreen(p);
  const box = useRef<HTMLDivElement>(null), stick = useRef(true), keep = useRef<number | null>(null);
  const [older, setOlder] = useState<Item[]>([]), [olderMore, setOlderMore] = useState<boolean | null>(null), [loading, setLoading] = useState(false);
  const [away, setAway] = useState(false);   // 아래에서 멀리 올라가 있으면 「맨 아래로」 버튼
  const [asks, toggleAsks] = useAsksOpen(p.id), [tools] = useTools();
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const t = talkOf(p.id), update = (f: (t: Talk) => void) => { f(talkOf(p.id)); redraw(); };
  const all = [...older, ...(data?.items ?? [])], keys = keysOf(all);
  const items = useRef(all); items.current = all;
  const bandH = () => box.current?.querySelector<HTMLElement>('[data-band]')?.offsetHeight ?? 0;   // 시킨 말 띠가 덮은 위쪽
  const toBottom = () => { const el = box.current; if (!el) return; stick.current = true; el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); };
  const toAsk = (at: number) => { stick.current = false; box.current?.querySelector(`[data-at="${at}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  // 물은 자리로 — 그 항목 맨 위에서 dy 아래가 화면 맨 위(띠가 있으면 띠 밑)에 오게
  const goMark = (key: string, dy: number) => {
    const el = box.current, n = el?.querySelector(`[data-key="${key}"]`);
    if (!el || !n) return;
    stick.current = false;
    el.scrollTo({ top: n.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop + dy - bandH(), behavior: 'smooth' });
  };
  useEffect(() => { setOlder([]); setOlderMore(null); }, [p.id, data?.file]);
  // 보낸 순간 — 맨 아래면 그대로 따라가고, 위로 올려 읽던 중이면 읽던 자리는 두고 지금 끝 항목 뒤에 오는 답을 떠 있는 카드로.
  // 눈이 어느 줄에 있었는지는 모르니 보던 범위 전체를 긴 답 옆에 표시한다.
  useEffect(() => {
    const on = (e: Event) => {
      const el = box.current, after = items.current.at(-1)?.at;
      if ((e as CustomEvent<string>).detail !== p.id || stick.current || !el || after === undefined) return;
      const top = el.scrollTop + bandH(), bottom = el.scrollTop + el.clientHeight, base = el.getBoundingClientRect().top - el.scrollTop;
      let mark: Mark | undefined;
      for (const n of el.querySelectorAll<HTMLElement>('[data-key]')) {
        const r = n.getBoundingClientRect(), at = r.top - base;
        if (r.height > 0 && at + r.height > top) { const from = Math.max(top, at); if (bottom > from) mark = { after, key: n.dataset.key!, dy: from - at, h: bottom - from }; break; }
      }
      update(t => { t.float = after; t.asides.set(after, false); if (mark) t.marks.push(mark); });
    };
    addEventListener(SENT_EVENT, on);
    return () => removeEventListener(SENT_EVENT, on);
  }, [p.id]);   // eslint-disable-line react-hooks/exhaustive-deps -- 읽는 것은 다 ref 다
  const more = older.length ? !!olderMore : !!data?.more;
  const loadOlder = () => {
    const first = older[0] ?? data?.items[0];
    if (loading || !more || first?.at === undefined) return;
    setLoading(true);
    get<ChatPage>(`/api/herdr/panes/${p.id}/chat?before=${first.at}`)
      .then(r => { const el = box.current; keep.current = el ? el.scrollHeight - el.scrollTop : null; setOlder(o => [...r.items, ...o]); setOlderMore(r.more); })
      .catch(() => undefined).finally(() => setLoading(false));
  };
  // 위에 붙인 만큼 내려 보던 자리를 지킨다
  useLayoutEffect(() => { const el = box.current; if (el && keep.current !== null) { el.scrollTop = el.scrollHeight - keep.current; keep.current = null; } }, [older.length]);
  useEffect(() => { const el = box.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [data, p.status, screen.lines.length, !!screen.menu]);
  if (error && !data) return <Empty>{String(error)}</Empty>;   // 한 번 실패해도(서버 재시작 등) 받아 둔 내용은 그대로
  const { found, hidden } = asideRows(all, t.asides);
  const askOf = (after: number) => first(all.find(i => i.kind === 'user' && (i.at ?? -1) > after)?.text ?? '') || '방금 보낸 말';
  const row = (it: Item, i: number) => {
    if (hidden[i]) return null;
    const k = keys[i], aside = it.kind === 'user' ? found.get(it.at ?? -1) : undefined;
    const mark = aside && t.marks.find(m => m.after === aside.after);
    // 곁 질문은 한 줄 띠 — 누르면 그 문답을 펴고 접는다
    const body = !aside ? <ChatItem key={k} k={k} it={it} agent={p.agent} tools={tools} /> : (
      <div key={k} data-key={k} data-at={it.at} className="space-y-1.5">
        <div role="button" tabIndex={0} onClick={() => update(t => t.asides.set(aside.after, !aside.open))}
          onKeyDown={e => { if (e.key === 'Enter') update(t => t.asides.set(aside.after, !aside.open)); }}
          className="ml-9 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed bg-muted/60 px-3 py-1.5 text-xs hover:bg-muted">
          <Icon className="size-3.5 text-accent-foreground">{CIRCLE}</Icon>
          <span className="shrink-0 font-semibold text-accent-foreground">카드로 본 질문</span>
          <span className="min-w-0 flex-1 truncate">{first(it.text)}</span>
          {mark && (
            <button onClick={e => { e.stopPropagation(); goMark(mark.key, mark.dy); }} title="보낸 순간 보던 자리로"
              className="flex shrink-0 items-center gap-0.5 rounded-full border bg-card px-2 py-0.5 hover:bg-muted">물은 자리<Icon className="size-3">{UP}</Icon></button>
          )}
          <span className="shrink-0 text-muted-foreground">{aside.open ? '접기' : '답 접힘'}</span>
          <svg viewBox="0 0 16 16" className={`size-3 shrink-0 text-muted-foreground transition-transform ${aside.open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6 4 4 4-4" /></svg>
        </div>
        {aside.open && <ChatItem it={it} agent={p.agent} tools={tools} />}
      </div>
    );
    // 이 항목에 걸친 물은 자리 — 왼쪽에 범위만큼 세로 막대와 맨 위 핀. 핀을 누르면 그때 답을 카드로 다시 띄운다(다시 누르면 닫는다).
    // ponytail: 막대 줄은 겹치는지 보지 않고 차례로 세 줄에 번갈아 세운다 — 많이 엉키면 범위로 줄을 나눈다
    const here = t.marks.flatMap((m, n) => m.key === k ? [{ m, x: 4 + (n % 3) * 9 }] : []);
    if (!here.length) return body;
    return (
      <div key={k} className="relative">
        {body}
        {here.map(({ m, x }) => (
          <Fragment key={m.after}>
            <span style={{ left: x, top: m.dy, height: m.h }} className={`pointer-events-none absolute w-[3px] rounded ${t.float === m.after ? 'bg-primary' : 'bg-primary/40'}`} />
            <button style={{ left: x - 8, top: m.dy - 8 }} title={`여기서 물음 — ${askOf(m.after)}`} onClick={() => { stick.current = false; update(t => { t.float = t.float === m.after ? undefined : m.after; }); }}
              className={`absolute grid size-[19px] place-items-center rounded-full border bg-accent text-accent-foreground ${t.float === m.after ? 'border-primary' : 'border-primary/50'}`}>
              <Icon className="size-2.5">{CIRCLE}</Icon>
            </button>
          </Fragment>
        ))}
      </div>
    );
  };
  // 떠 있는 답 카드 — 그 질문의 답만(핀으로 옛 질문을 다시 띄워도 그 뒤 다른 문답은 섞지 않는다)
  const after = t.float, fl = after === undefined ? undefined : answerOf(all, after);
  const spin = screen.lines.findLastIndex(l => SPIN.test(l));
  const wait = screen.menu ? '답을 기다린다 — 아래 입력칸에서 고른다' : p.status === 'working' ? (spin >= 0 ? screen.lines[spin].trim().replace(/^\S+\s+/, '') : '쓰는 중…') : '아직 답이 없다';
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
    <div ref={box} onScroll={e => {
      const el = e.currentTarget, gap = el.scrollHeight - el.scrollTop - el.clientHeight;
      stick.current = gap < 80; setAway(gap > 400);
      if (stick.current && talkOf(p.id).float !== undefined) update(t => { t.float = undefined; });   // 맨 아래로 오면 답이 제자리에 보이니 카드는 닫는다
      if (el.scrollTop < 60) loadOlder();
    }}
      className="min-h-0 flex-1 space-y-4 overflow-y-auto rounded-xl border bg-card px-4 py-4">
      {asks && <AskBand items={all} topic={p.topic} jump={toAsk} close={toggleAsks} />}
      {!data ? <Empty>불러오는 중…</Empty> : !data.items.length && <Empty>아직 대화가 없다(새 세션이거나 기록을 못 찾음 — 「원래 화면」 으로 본다)</Empty>}
      {more && (
        <button onClick={loadOlder} disabled={loading} className="mx-auto block rounded-full border bg-muted/50 px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60">
          {loading ? '불러오는 중…' : '이전 대화 더 보기'}
        </button>
      )}
      {!more && older.length > 0 && <p className="text-center text-xs text-muted-foreground/70">대화 처음</p>}
      {all.map(row)}
      {screen.menu ? <WaitNote menu={screen.menu} /> : (p.status === 'working' || !screen.input) && screen.raw.length > 0 && <LiveText raw={screen.raw} lines={screen.lines} working={p.status === 'working'} />}
      {away && after === undefined && (
        <div className="pointer-events-none sticky bottom-0 flex justify-center">
          <button onClick={toBottom} className="pointer-events-auto flex items-center gap-1.5 rounded-full border bg-card/95 px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur hover:bg-muted">
            <Icon className="size-3.5">{DOWN}</Icon>
            맨 아래로{p.status === 'working' && <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />}
          </button>
        </div>
      )}
    </div>
    {after !== undefined && (
      <FloatCard asked={fl ? first(fl.ask.text) : '방금 보낸 말'} said={fl?.said ?? []} working={p.status === 'working'} wait={wait}
        marked={t.marks.some(m => m.after === after)}
        onUnpin={() => update(t => { t.marks = t.marks.filter(m => m.after !== after); })}
        onClose={() => update(t => { t.float = undefined; })}
        // 제자리에서 보겠다는 뜻이니 그 문답은 펴 두고, 그 질문을 화면 맨 위로(핀으로 다시 띄운 옛 질문은 맨 아래에 있지 않다)
        onDown={() => {
          update(t => { t.asides.set(after, true); t.float = undefined; });
          requestAnimationFrame(() => {
            const el = box.current, q = fl && el?.querySelector(`[data-at="${fl.ask.at}"]`);
            if (!el || !q) return toBottom();
            stick.current = false;
            el.scrollTo({ top: q.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - bandH() - 8, behavior: 'smooth' });
          });
        }} />
    )}
    </div>
  );
}

// 답 카드 자리 — 끌거나 늘린 적 있으면 대화 칸 대비 비율(x y 너비 높이)로 이 브라우저에 기억한다. 없으면 아래에 붙여 내용만큼(칸 높이 절반까지).
const CARD_KEY = 'edith.chat.card';
let cardAt: Rect | null = (() => {
  try { const r = JSON.parse(localStorage.getItem(CARD_KEY) ?? 'null'); return Array.isArray(r) && r.length === 4 && r.every(n => Number.isFinite(n)) ? cardRect(r as Rect, 0, 0, false) : null; } catch { return null; }
})();

function FloatCard({ asked, said, working, wait, marked, onDown, onUnpin, onClose }: {
  asked: string; said: Item[]; working: boolean; wait: string; marked: boolean; onDown: () => void; onUnpin: () => void; onClose: () => void;
}) {
  const card = useRef<HTMLDivElement>(null), [rect, setRect] = useState(cardAt);
  const drag = useRef<{ x: number; y: number; from: Rect; resize: boolean } | null>(null);
  // 머리줄을 끌면 옮기고, 오른쪽 아래 모서리를 끌면 크기를 바꾼다(단추는 누르기만). 아래에 붙은 카드를 처음 끌 때 지금 자리를 비율로 바꾼다.
  const grab = (resize: boolean) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    const c = card.current, wrap = c?.parentElement;
    if (!c || !wrap) return;
    const w = wrap.getBoundingClientRect(), r = c.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, resize, from: rect ?? [(r.left - w.left) / w.width, (r.top - w.top) / w.height, r.width / w.width, r.height / w.height] };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current, w = card.current?.parentElement?.getBoundingClientRect();
    if (d && w) setRect(cardRect(d.from, (e.clientX - d.x) / w.width, (e.clientY - d.y) / w.height, d.resize));
  };
  const drop = () => {
    if (!drag.current) return;
    drag.current = null; cardAt = rect;
    try { localStorage.setItem(CARD_KEY, JSON.stringify(rect)); } catch { /* 저장 안 됨 */ }
  };
  const style = rect ? { left: `${rect[0] * 100}%`, top: `${rect[1] * 100}%`, width: `${rect[2] * 100}%`, height: `${rect[3] * 100}%` } : undefined;
  return (
    <div ref={card} style={style} className={`absolute z-20 flex flex-col rounded-xl border border-primary/25 bg-card shadow-xl ${rect ? '' : 'right-3 bottom-3 left-3 max-h-[50%]'}`}>
      <div onPointerDown={grab(false)} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}
        className="flex shrink-0 cursor-grab items-center gap-2 border-b px-3 py-1.5 select-none active:cursor-grabbing">
        <Icon className="size-3.5 text-accent-foreground">{CIRCLE}</Icon>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{asked}</span>
        {working && <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-sky-500" />}
        <button onClick={onDown} className="flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium hover:bg-muted">답 자리로<Icon className="size-3.5">{DOWN}</Icon></button>
        {marked && <button onClick={onUnpin} title="관련 없는 질문이었으면 물은 자리 표시를 지운다" className="shrink-0 rounded-full px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted">핀 지우기</button>}
        <button onClick={onClose} title="카드 닫기" aria-label="카드 닫기" className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><Icon className="size-3.5"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon></button>
      </div>
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 py-2.5">
        {said.map((it, i) => <Answer key={i} text={it.text} t={it.t} />)}
        {(!said.length || working) && <p className="text-xs text-muted-foreground">{wait}</p>}
      </div>
      <div onPointerDown={grab(true)} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} title="끌어서 크기 바꾸기"
        className="absolute right-0 bottom-0 size-[18px] cursor-nwse-resize">
        <span className="absolute right-[5px] bottom-[5px] size-2 rounded-br-[3px] border-r-2 border-b-2 border-muted-foreground" />
      </div>
    </div>
  );
}

// 기록에 아직 없는 부분 — 스피너 줄(「✻ Tempering… (3s · ↓ 146 tokens)」)은 상태 알약으로, 그 위는 진행 중인 화면(터미널 색 그대로),
// 그 아래(첨부 아이콘·사용량 안내 등)는 뺀다.
const SPIN = /^\s*[^\p{L}\p{N}\s]\s+\p{L}[^(]*\(\d+(\.\d+)?[smh]/u;
function LiveText({ raw, lines, working }: { raw: string[]; lines: string[]; working: boolean }) {
  const at = lines.findLastIndex(l => SPIN.test(l));
  const body = (at >= 0 ? raw.slice(0, at) : raw).join('\n').replace(/^(\s*\n)+|(\n\s*)+$/g, '');
  const status = at >= 0 ? lines[at].trim().replace(/^\S+\s+/, '') : '';
  return (
    <div className="ml-9 space-y-2">
      {body && <Ansi text={body} />}
      {(status || working) && (
        <div className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
          <span className="size-1.5 animate-pulse rounded-full bg-primary" />{status || '작업 중'}
        </div>
      )}
    </div>
  );
}

// 도구 종류마다 색 — 셸 실행(주황)·읽기(하늘)·고치기(보라)·찾기(청록)·웹·MCP(분홍)·하위 에이전트(인디고)·질문(주황).
const TOOL: [RegExp, string][] = [
  [/^(Bash|exec|shell|BashOutput|KillShell)$/, 'text-amber-600 dark:text-amber-400'], [/^(Read|View)$/, 'text-sky-600 dark:text-sky-400'],
  [/^(Edit|MultiEdit|Write|NotebookEdit|apply_patch)$/, 'text-violet-600 dark:text-violet-400'], [/^(Grep|Glob|LS|ToolSearch)$/, 'text-teal-600 dark:text-teal-400'],
  [/^(WebFetch|WebSearch|mcp__.*)$/, 'text-pink-600 dark:text-pink-400'], [/^(Agent|Task|Skill|TaskCreate|TaskUpdate)$/, 'text-indigo-600 dark:text-indigo-400'],
  [/^질문$/, 'text-orange-600 dark:text-orange-400'],
];
const Avatar = ({ agent }: { agent: string | null }) =>
  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent ring-1 ring-border"><Kind agent={agent} /></span>;

// 새로 붙은 항목만 그린다 — 다시 받은 목록에서 바뀌지 않은 항목은 TanStack Query 가 같은 객체로 남겨 둔다.
const ChatItem = memo(function ChatItem({ it, agent, tools, k }: { it: Item; agent: string | null; tools: boolean; k?: string }) {
  if (it.kind === 'user') return (
    <div data-at={it.at} data-key={k} className="ml-auto w-fit max-w-[82%] rounded-2xl rounded-br-md border border-primary/20 bg-accent px-3.5 py-2 text-[0.84375rem] leading-relaxed break-words whitespace-pre-wrap text-foreground shadow-xs">{it.text}</div>
  );
  // 다른 Claude 세션이 SendMessage 로 보낸 말 — 사람 입력(오른쪽)과 헷갈리지 않게 왼쪽에 점선 말풍선과 보낸 세션 이름으로
  if (it.kind === 'peer') return (
    <div data-at={it.at} data-key={k} className="ml-9 w-fit max-w-[82%] rounded-2xl rounded-tl-md border border-dashed border-primary/40 bg-card px-3.5 py-2 text-[0.84375rem] leading-relaxed break-words whitespace-pre-wrap">
      <div className="mb-0.5 text-[0.6875rem] font-semibold text-primary">{it.from ?? '다른 Claude 세션'} 에게서 받은 메시지</div>{it.text}
    </div>
  );
  // 카드 답은 말풍선 바탕 없이 카드를 폭 그대로(폰에서 좁아지지 않게)
  if (it.kind === 'text') return <div data-key={k} className="flex gap-3"><Avatar agent={agent} /><div className="min-w-0 flex-1"><div className={hasCard(it.text) ? 'max-w-full' : 'w-fit max-w-full rounded-2xl rounded-tl-md bg-muted/70 px-3.5 py-2.5'}><Answer text={it.text} t={it.t} /></div></div></div>;
  if (it.kind === 'out') return <div data-key={k} className="ml-9"><Ansi text={it.text} /></div>;
  // 도구 줄(Bash·Write…)은 「도구」 를 켰을 때만 — 꺼도 대화인 선택 질문·다른 세션에 보낸 말, 막힌 줄(빨강)은 남긴다
  if (!tools && !it.blocked && !/^(질문|SendMessage) /.test(it.text)) return null;
  const [name, ...rest] = it.text.split(' '), tone = TOOL.find(([re]) => re.test(name))?.[1] ?? 'text-muted-foreground';
  return (
    <details data-key={k} className="group ml-9">
      <summary className={`flex max-w-full cursor-pointer list-none items-center gap-2 rounded-lg border px-2.5 py-1 font-mono text-[0.71875rem] hover:bg-muted/60 ${it.error ? 'border-destructive/40 bg-destructive/5' : 'bg-muted/40'}`}>
        <span className="text-muted-foreground transition-transform group-open:rotate-90">›</span>
        {it.blocked && <span className="shrink-0 rounded bg-destructive/10 px-1 font-sans font-semibold text-destructive">막힘</span>}
        <span className={`shrink-0 font-semibold ${it.error ? 'text-destructive' : tone}`}>{name}</span>
        <span className="truncate text-muted-foreground">{rest.join(' ')}</span>
      </summary>
      {it.result && <pre className="code-panel mt-1.5 max-h-72 overflow-auto break-all whitespace-pre-wrap">{it.result}</pre>}
    </details>
  );
});

// 대화 끝 「답을 기다린다」 말풍선 — 자세한 것은 아래 입력칸 카드에. main · master 푸시 질문(커밋 지킴이)과 「⚠ 되돌리기 어려운 선택」 질문은 빨강
function WaitNote({ menu }: { menu: Menu }) {
  const mp = mainPush(menu), warn = warnAsk(menu), q = mp?.question ?? menu.question;
  return (
    <div className={`ml-9 rounded-xl border px-3.5 py-2.5 text-sm ${mp || warn ? 'border-rose-500/40 bg-rose-500/10' : 'border-amber-500/30 bg-amber-500/10'}`}>
      <div className={`flex items-center gap-1.5 text-xs font-semibold ${mp || warn ? 'text-rose-700 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}`}>
        {mp ? <><Icon className="size-3.5">{WARN}</Icon>{mp.branch} 푸시를 기다린다 — 아래 입력칸에서 고른다</>
          : warn ? <><Icon className="size-3.5">{WARN}</Icon>되돌리기 어려운 선택을 기다린다 — 아래 입력칸에서 고른다</>
          : <><span className="size-1.5 animate-pulse rounded-full bg-amber-500" />답을 기다린다 — 아래 입력칸에서 고른다</>}
      </div>
      {q && <div className="mt-1 whitespace-pre-wrap">{guardCard(q)?.why ?? q.split('\n')[0]}</div>}
    </div>
  );
}
