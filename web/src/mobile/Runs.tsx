// 폰 런 — 목록(진행 막대)과 런 하나(단계 세로 줄 · 멈춤 · 이어서 · 건너뛰기 · 런 칸 열기). 그림 · 고치기 · 새 런은 PC 런 화면에서.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, useHerdr } from '../api.ts';
import { runNo } from '../runFlow.ts';
import { toast } from '../copy.ts';
import { phoneRuns, runPct, type RunItem } from './data.ts';
import { Sub } from './Mobile.tsx';

export const RUN_LABEL: Record<string, string> = { queued: '대기', running: '도는 중', check: '확인 필요', stopped: '멈춤', done: '끝', dropped: '버림' };
export const RUN_TEXT: Record<string, string> = {
  queued: 'text-violet-700 dark:text-violet-300', running: 'text-sky-700 dark:text-sky-400', check: 'text-amber-700 dark:text-amber-400',
  stopped: 'text-muted-foreground', done: 'text-emerald-700 dark:text-emerald-400',
};
const BAR: Record<string, string> = { running: 'bg-sky-500', check: 'bg-amber-500', done: 'bg-emerald-500' };
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60_000); return m < 60 ? `${Math.max(m, 1)}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };

export function RunList({ runs }: { runs: RunItem[] }) {
  const list = phoneRuns(runs);
  return (
    <div className="flex flex-col gap-2.5 px-4 pb-4">
      {list.map(r => (
        <a key={r.id} href={`#/runs/${r.id}`} className={`rounded-2xl bg-card p-4 shadow-sm ${r.state === 'check' ? 'ring-[1.5px] ring-amber-500' : ''}`}>
          <div className="flex items-center gap-2 text-xs"><span className="font-mono text-muted-foreground">{runNo(r.id)}</span><b className={RUN_TEXT[r.state]}>● {RUN_LABEL[r.state] ?? r.state}</b><span className="ml-auto text-muted-foreground">{ago(r.created)}</span></div>
          <b className="mt-0.5 block">{r.title || r.name}</b>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${BAR[r.state] ?? 'bg-muted-foreground/40'}`} style={{ width: `${runPct(r)}%` }} /></div>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">{r.state === 'check' && r.reason ? r.reason : `${r.done} / ${r.total} 단계`}</p>
        </a>
      ))}
      {!list.length && <p className="py-10 text-center text-muted-foreground">런이 없다 — 새 런은 PC 런 화면에서</p>}
      {list.length > 0 && <p className="text-center text-[0.8125rem] text-muted-foreground">그림 · 단계 고치기 · 새 런은 PC 에서</p>}
    </div>
  );
}

// 런 하나 — 서버 응답 중 쓰는 칸만(전체 모양은 Runs.tsx Run)
type Step = { key: string; title: string; lane: string; boxes?: { name: string }[]; fixOnly?: boolean };
type Node = { state: string; line?: string; summary?: string; reason?: string };
type RunFull = { id: number; name: string; title?: string; tag?: string; state: string; reason?: string; pane?: string; steps: Step[]; nodes: Record<string, Node> };
const LIVE = ['sending', 'running', 'blocked', 'check', 'stopped'];
const MARK: Record<string, { bg: string; text: string }> = {
  done: { bg: 'bg-emerald-500 border-emerald-500', text: '✓' }, skipped: { bg: 'bg-muted-foreground/40 border-muted-foreground/40', text: '–' },
  running: { bg: 'bg-sky-500 border-sky-500', text: '●' }, sending: { bg: 'bg-sky-500 border-sky-500', text: '●' },
  blocked: { bg: 'bg-amber-500 border-amber-500', text: '!' }, check: { bg: 'bg-amber-500 border-amber-500', text: '!' }, stopped: { bg: 'bg-amber-500 border-amber-500', text: '‖' },
};
const NODE_NOTE: Record<string, string> = { done: '끝', skipped: '건너뜀', running: '도는 중', sending: '보내는 중', blocked: '사람 확인을 기다림', check: '확인 필요', stopped: '멈춤', wait: '' };

export function RunView({ id, back }: { id: number; back: () => void }) {
  const qc = useQueryClient(), panes = useHerdr().data?.panes;
  const r = useQuery({ queryKey: ['run', id], queryFn: () => get<RunFull>(`/api/runs/${id}`), refetchInterval: 3000 }).data;
  const [busy, setBusy] = useState(false);
  if (!r) return <Sub title={`런 ${runNo(id)}`} back={back}><p className="px-4 py-10 text-center text-muted-foreground">불러오는 중…</p></Sub>;
  const cur = r.steps.find(s => LIVE.includes(r.nodes[s.key]?.state ?? ''));
  const act = async (what: 'stop' | 'resume' | 'skip', key?: string) => {
    setBusy(true);
    try { await post(`/api/runs/${r.id}/${what}`, key ? { key } : {}); await qc.invalidateQueries({ queryKey: ['run', r.id] }); await qc.invalidateQueries({ queryKey: ['runs'] }); }
    catch (e) { toast(`하지 못했다 — ${(e as Error).message}`, 5000); }
    setBusy(false);
  };
  const paneOpen = !!r.pane && !!panes?.some(p => p.id === r.pane);
  const btn = 'flex h-12 flex-1 items-center justify-center rounded-xl border bg-card text-[0.9375rem] font-bold disabled:opacity-50';
  // 건너뛰기는 PC 런 화면과 같은 때만 — 확인 필요 · 멈춘 노드
  const canSkip = !!cur && !cur.fixOnly && ['check', 'stopped'].includes(r.nodes[cur.key]?.state ?? '') && r.state !== 'dropped';
  const bar = r.state === 'running' || r.state === 'check' || r.state === 'stopped' || canSkip || paneOpen;
  return (
    <Sub back={back} title={<span className="block"><span className="block font-mono text-xs font-normal text-muted-foreground">{runNo(r.id)} · <b className={RUN_TEXT[r.state]}>{RUN_LABEL[r.state] ?? r.state}</b></span><span className="block truncate">{r.title || r.name}</span></span>}>
      <div className="flex-1 px-4 py-4">
        {r.state === 'check' && r.reason && <p className="mb-3 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">{r.reason}</p>}
        {r.steps.map((s, i) => {
          const n = r.nodes[s.key], st = n?.state ?? 'wait', m = MARK[st], now = s === cur;
          return (
            <div key={s.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className={`grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold text-white ${m?.bg ?? 'border-border bg-card'}`}>{m?.text ?? ''}</span>
                {i < r.steps.length - 1 && <span className="min-h-4 w-0.5 flex-1 bg-border" />}
              </div>
              <div className={`min-w-0 flex-1 pb-3.5 ${now ? '-mt-1 mb-2 rounded-xl bg-card px-3 py-2 shadow-sm ring-[1.5px] ring-sky-500' : ''}`}>
                <b className={st === 'wait' ? 'text-muted-foreground' : ''}>{s.title}</b>
                <p className="text-[0.8125rem] text-muted-foreground">{[s.boxes?.map(b => b.name).join(' › ') || s.lane, NODE_NOTE[st]].filter(Boolean).join(' · ')}</p>
                {now && (n?.line || n?.reason) && <p className="mt-1 text-sm break-words">{n.reason || n.line}</p>}
                {st === 'done' && n?.summary && <p className="mt-0.5 line-clamp-2 text-[0.8125rem] text-muted-foreground">{n.summary}</p>}
              </div>
            </div>
          );
        })}
      </div>
      {bar && (
        <div className="sticky bottom-0 flex shrink-0 gap-2 border-t bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {r.state === 'running' && <button className={`${btn} text-destructive`} disabled={busy} onClick={() => void act('stop')}>멈춤</button>}
          {(r.state === 'check' || r.state === 'stopped') && <button className={btn} disabled={busy} onClick={() => void act('resume')}>이어서</button>}
          {canSkip && <button className={btn} disabled={busy} onClick={() => void act('skip', cur!.key)}>건너뛰기</button>}
          {paneOpen && <a href={`#/herdr/${r.pane}`} className={`${btn} border-primary bg-primary text-primary-foreground`}>런 칸 열기</a>}
        </div>
      )}
    </Sub>
  );
}
