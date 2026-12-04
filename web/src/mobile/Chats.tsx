// 폰 대화 — 메신저 대화방 목록처럼 herdr pane 들(상태 고리 · 주제 · 승인 표시), 누르면 그 대화(결론만 펴고 나머지는 칩) + 입력칸.
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { post, useHerdr, type HPane } from '../api.ts';
import { Chat } from '../Chat.tsx';
import { ShellLog } from '../ShellLog.tsx';
import { PromptBox } from '../Prompt.tsx';
import { CompactAnswer } from '../Answer.tsx';
import { Kind, STATUS, paneText } from '../herdrUi.tsx';
import { isAgent } from '../Asks.tsx';
import { IconButton, BACK, Sub } from './Mobile.tsx';

type Filter = 'all' | 'blocked' | 'working' | 'done' | 'behind';
// 거르기 색 — 고른 것은 그 상태 색으로 채우고(흰 글씨), 안 고른 것은 색 점만
const SEGS: { f: Filter; label: string; fill: string; dot: string }[] = [
  { f: 'all', label: '전체', fill: 'bg-foreground', dot: 'bg-muted-foreground/60' },
  { f: 'blocked', label: '승인', fill: 'bg-orange-700', dot: 'bg-amber-500' },
  { f: 'working', label: '작업 중', fill: 'bg-sky-700', dot: 'bg-sky-500' },
  { f: 'done', label: '끝남', fill: 'bg-emerald-700', dot: 'bg-emerald-500' },
];
const RING: Record<string, string> = { blocked: 'ring-amber-500', working: 'ring-sky-500', done: 'ring-emerald-500' };
// 목록 차례 — 승인 대기 · 작업 중 · 끝남 · 그 밖(대기), 셸은 맨 뒤
const ORDER: Record<string, number> = { blocked: 0, working: 1, done: 2 };
const rank = (p: HPane) => isAgent(p) ? ORDER[p.status ?? ''] ?? 3 : 4;

export function ChatList() {
  const data = useHerdr().data;
  const [f, setF] = useState<Filter>(() => (new URLSearchParams(location.hash.split('?')[1]).get('f') as Filter | null) ?? 'all'), [q, setQ] = useState('');
  const ws = (p: HPane) => data?.workspaces.find(w => w.workspace_id === p.workspace)?.label ?? '';
  const all = (data?.panes ?? []).slice().sort((a, b) => rank(a) - rank(b));
  const count = (x: Filter) => x === 'all' ? all.length : all.filter(p => x === 'behind' ? p.behind : p.status === x).length;
  const shown = all.filter(p => (f === 'all' || (f === 'behind' ? p.behind : p.status === f)) && (!q.trim() || `${paneText(p)} ${ws(p)} ${p.topic ?? ''}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <div className="flex min-h-full flex-col">
      <div className="shrink-0 px-4 pb-2.5">
        <input aria-label="대화 찾기" value={q} onChange={e => setQ(e.target.value)} placeholder="대화 · 워크스페이스 찾기"
          className="h-11 w-full rounded-xl bg-muted px-3.5 text-[0.9375rem] outline-none focus:ring-2 focus:ring-ring/50" />
        <div className="mt-2 flex gap-1 rounded-xl bg-muted p-1">
          {SEGS.map(s => {
            const on = f === s.f || (s.f === 'working' && f === 'behind');
            return (
              <button key={s.f} onClick={() => setF(s.f)} aria-pressed={on}
                className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[0.8125rem] font-bold ${on ? `${s.fill} text-white shadow-sm` : 'text-foreground'}`}>
                <span className={`size-1.5 shrink-0 rounded-full ${on ? 'bg-white' : s.dot}`} />{s.label} {count(s.f)}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex-1 bg-card">
        {shown.map(p => (
          <a key={p.id} href={`#/herdr/${p.id}`} className="flex min-h-[4.5rem] items-center gap-3 border-b px-4">
            <Avatar p={p} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5"><b className="truncate">{paneText(p)}</b><span className="shrink-0 truncate text-[0.8125rem] text-muted-foreground">{ws(p)}</span></div>
              <div className="flex items-center gap-1.5">
                <span className={`min-w-0 flex-1 truncate text-sm ${p.topic ? 'font-semibold text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}`}>{p.topic || (isAgent(p) ? STATUS[p.status ?? ''] ?? '대기' : p.cwd.replace(/^\/(Users|home)\/[^/]+/, '~'))}</span>
                {p.status === 'blocked' && <span className={`shrink-0 rounded-full px-2 py-px text-[0.6875rem] font-extrabold text-white ${p.push ? 'bg-rose-600' : 'bg-orange-600'}`}>{p.push ? `${p.push} 푸시` : '승인'}</span>}
                {p.behind && <span className="shrink-0 text-[0.6875rem] font-bold text-sky-700 dark:text-sky-400">◌ 뒤에서</span>}
              </div>
            </div>
          </a>
        ))}
        {!shown.length && <p className="py-10 text-center text-muted-foreground">{data ? '찾는 대화가 없습니다.' : '불러오는 중…'}</p>}
      </div>
    </div>
  );
}

// 상태 고리 안에 종류 아이콘(Claude · Codex · 셸)
function Avatar({ p, small }: { p: HPane; small?: boolean }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-background ring-[2.5px] ring-inset ${RING[p.status ?? ''] ?? 'ring-border'} ${small ? 'size-9' : 'size-11'}`}>
      <span className={small ? '[&>*]:size-4' : '[&>*]:size-5'}><Kind agent={p.agent} /></span>
    </span>
  );
}

export function ChatView({ id, back }: { id: string; back: () => void }) {
  const data = useHerdr().data, p = data?.panes.find(x => x.id === id), qc = useQueryClient();
  // 끝난 대화를 보고 있으면 herdr 에 「봤다」 를 알린다(데스크톱 pane 보기와 같게) — 화면이 안 보이는 동안은 하지 않는다
  useEffect(() => {
    if (!p) return;
    const seen = () => {
      if (p.status === 'done' && document.visibilityState === 'visible')
        void post(`/api/herdr/panes/${p.id}/focus`, {}).then(() => qc.invalidateQueries({ queryKey: ['herdr'] })).catch(() => undefined);
    };
    seen();
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, [p?.id, p?.status, qc]);   // eslint-disable-line react-hooks/exhaustive-deps -- p 는 매번 새 객체
  if (!p) return <Sub title="대화" back={back}><p className="px-4 py-10 text-center text-muted-foreground">{data ? '이 대화는 닫혔다' : '불러오는 중…'}</p></Sub>;
  const ws = data?.workspaces.find(w => w.workspace_id === p.workspace)?.label;
  const tone = p.status === 'blocked' ? 'text-orange-700 dark:text-orange-400' : p.status === 'working' ? 'text-sky-700 dark:text-sky-400' : 'text-emerald-700 dark:text-emerald-400';
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-[3.75rem] shrink-0 items-center gap-2 border-b bg-card pr-3 pl-1">
        <IconButton label="뒤로" onClick={back}>{BACK}</IconButton>
        <Avatar p={p} small />
        <div className="min-w-0 flex-1">
          <b className="block truncate">{paneText(p)}</b>
          <span className="block truncate text-xs font-semibold">
            <span className={tone}>{p.push ? `${p.push} 푸시 승인 대기` : STATUS[p.status ?? ''] ?? ws}</span>
            {p.topic && <span className="text-amber-700 dark:text-amber-400"> · {p.topic}</span>}
          </span>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col px-2 pt-2">
        <CompactAnswer.Provider value={true}>{isAgent(p) ? <Chat p={p} /> : <ShellLog p={p} />}</CompactAnswer.Provider>
      </div>
      <div className="shrink-0 px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]"><PromptBox key={p.id} p={p} /></div>
    </div>
  );
}
