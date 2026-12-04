// 폰 홈 — 승인 · 작업 중 · 런 · 배포를 한 화면에. 첫 승인은 여기서 바로 고르고, 나머지는 「나머지 승인 n개」(#/approvals).
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useHerdr, type HPane } from '../api.ts';
import { useScreen } from '../Chat.tsx';
import { pickOption } from '../Prompt.tsx';
import { isFree } from '../screenMenu.ts';
import { PushTag, paneText } from '../herdrUi.tsx';
import { isAgent } from '../Asks.tsx';
import { runNo } from '../runFlow.ts';
import { toast } from '../copy.ts';
import { phoneRuns, runPct, deployCards, type Approval, type RunItem } from './data.ts';
import { useDeploy } from './Deploy.tsx';
import { RUN_LABEL, RUN_TEXT } from './Runs.tsx';

const card = 'rounded-2xl bg-card p-4 shadow-sm';

export function Home({ appr, runs }: { appr: Approval[]; runs: RunItem[] }) {
  const panes = (useHerdr().data?.panes ?? []).filter(isAgent), board = useDeploy().data;
  const n = (s: string) => panes.filter(p => p.status === s).length;
  const tiles = [
    { label: '작업 중', n: n('working'), f: 'working', tone: 'text-sky-700 dark:text-sky-400' },
    { label: '끝남', n: n('done'), f: 'done', tone: 'text-emerald-700 dark:text-emerald-400' },
    { label: '뒤에서', n: panes.filter(p => p.behind).length, f: 'behind', tone: 'text-sky-700 dark:text-sky-400' },
  ];
  const live = phoneRuns(runs).filter(r => r.state !== 'done').slice(0, 2);
  const cards = board ? deployCards(board) : [], next = cards.find(c => c.date), nextN = cards.filter(c => c.date && c.date === next?.date).length;
  return (
    <div className="flex flex-col gap-3 px-4 pb-4">
      {appr.length ? (
        <section className={`${card} ring-[1.5px] ring-amber-500`}>
          <h2 className="mb-2 flex items-center gap-2 text-[0.8125rem] font-bold text-amber-700 dark:text-amber-400"><span className="size-2 rounded-full bg-amber-500" />승인 {appr.length}</h2>
          <ApprovalBody a={appr[0]} />
          {appr.length > 1 && <a href="#/approvals" className="mt-3 block py-1.5 text-center text-sm font-bold text-accent-foreground">나머지 승인 {appr.length - 1}개 보기 ›</a>}
        </section>
      ) : (
        <section className={`${card} flex items-center gap-2.5 font-bold text-emerald-700 dark:text-emerald-400`}><span className="size-2.5 rounded-full bg-emerald-500" />승인할 것 없음</section>
      )}

      <div className="grid grid-cols-3 gap-2">
        {tiles.map(t => (
          <a key={t.f} href={`#/herdr?f=${t.f}`} className="rounded-2xl bg-card p-3 shadow-sm">
            <b className={`block text-2xl ${t.tone}`}>{t.n}</b><span className="text-[0.8125rem] text-muted-foreground">{t.label}</span>
          </a>
        ))}
      </div>

      <section className={card}>
        <h2 className="mb-1 flex items-center text-[0.8125rem] font-bold text-muted-foreground">런<span className="ml-auto font-semibold">도는 중 {runs.filter(r => r.state === 'running').length}</span></h2>
        {live.length ? live.map(r => (
          <a key={r.id} href={`#/runs/${r.id}`} className="block py-1.5">
            <div className="flex items-center gap-2 text-sm"><b className="min-w-0 flex-1 truncate">{r.title || r.name}</b><span className={`shrink-0 text-xs font-bold ${RUN_TEXT[r.state] ?? ''}`}>{RUN_LABEL[r.state] ?? r.state}</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-sky-500" style={{ width: `${runPct(r)}%` }} /></div>
          </a>
        )) : <p className="py-1 text-sm text-muted-foreground">도는 런이 없다</p>}
      </section>

      <a href="#/deploy" className={card}>
        <h2 className="mb-1 flex items-center text-[0.8125rem] font-bold text-muted-foreground">배포<span className="ml-auto font-semibold">안건 {cards.length}</span></h2>
        {!board ? <p className="text-sm text-muted-foreground">읽는 중…</p> : next ? <>
          <p className="text-[0.9375rem]"><b>{next.date!.slice(5).replace('-', '/')}</b> 배포 예정 · 안건 {nextN}</p>
          {cards.some(c => c.left) && <p className="text-[0.8125rem] text-amber-700 dark:text-amber-400">배포 전 할 일 {cards.reduce((s, c) => s + c.left, 0)}개 남음</p>}
        </> : <p className="text-sm text-muted-foreground">배포일이 잡힌 안건이 없다</p>}
      </a>
    </div>
  );
}

// 승인 전체 — 홈의 「나머지 승인 n개 보기」
export function ApprovalList({ list }: { list: Approval[] }) {
  if (!list.length) return <p className="px-4 py-10 text-center text-muted-foreground">승인할 것이 없습니다.</p>;
  return <div className="flex flex-col gap-3 p-3">{list.map(a => <section key={a.kind === 'pane' ? a.pane.id : a.run.id} className={`${card} ring-[1.5px] ring-amber-500`}><ApprovalBody a={a} /></section>)}</div>;
}

function ApprovalBody({ a }: { a: Approval }) {
  const ws = useHerdr().data?.workspaces;
  if (a.kind === 'run') return (
    <div>
      <div className="flex items-center gap-2"><b>런 {runNo(a.run.id)}</b><span className="text-xs font-bold text-amber-700 dark:text-amber-400">확인 필요</span></div>
      <p className="text-sm font-bold text-amber-700 dark:text-amber-400">{a.run.title || a.run.name}</p>
      {a.run.reason && <p className="mt-1 text-sm text-muted-foreground">{a.run.reason}</p>}
      <a href={`#/runs/${a.run.id}`} className="mt-3 flex h-11 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground">런 보러 가기</a>
    </div>
  );
  const p = a.pane;
  return (
    <div>
      <div className="flex items-center gap-2"><b className="min-w-0 truncate">{paneText(p)}</b><span className="shrink-0 text-[0.8125rem] text-muted-foreground">{ws?.find(w => w.workspace_id === p.workspace)?.label}</span></div>
      {p.topic && <p className="truncate text-sm font-bold text-amber-700 dark:text-amber-400">{p.topic}</p>}
      {p.push && <div className="mt-1"><PushTag branch={p.push} /></div>}
      <InlineAsk p={p} />
    </div>
  );
}

// 질문과 선택지 — 고르기만 하면 되는 질문은 여기서 바로, 직접 쓰는 선택지 · 여럿 고르기는 대화 화면에서
function InlineAsk({ p }: { p: HPane }) {
  const { menu } = useScreen(p), qc = useQueryClient(), [busy, setBusy] = useState(false);
  const open = <a href={`#/herdr/${p.id}`} className="mt-2 flex h-11 items-center justify-center rounded-xl border font-bold">대화에서 답하기</a>;
  if (!menu) return <><p className="mt-2 text-sm text-muted-foreground">질문을 읽는 중…</p>{open}</>;
  const simple = !menu.multi && !menu.options.some(o => isFree(o.label));
  const pick = async (o: (typeof menu.options)[number]) => {
    setBusy(true);
    try { await pickOption(p.id, menu, o); toast(`${paneText(p)} · ${o.label}`); }
    catch (e) { toast(`보내지 못했다 — ${(e as Error).message}`, 4000); }
    setBusy(false);
    void qc.invalidateQueries({ queryKey: ['live', p.id] }); void qc.invalidateQueries({ queryKey: ['herdr'] });
  };
  return (
    <div className="mt-2">
      {menu.question && <p className="line-clamp-6 rounded-xl bg-muted px-3 py-2 text-[0.84375rem] break-words whitespace-pre-wrap">{menu.question}</p>}
      {simple ? (
        <div className="mt-2 flex flex-col gap-2">
          {menu.options.map((o, i) => (
            <button key={o.n} disabled={busy} onClick={() => void pick(o)}
              className={`min-h-11 rounded-xl px-3.5 py-2 text-left text-sm font-bold disabled:opacity-60 ${i === 0 ? 'bg-primary text-primary-foreground' : 'border bg-card'}`}>{o.n}. {o.label}</button>
          ))}
          <a href={`#/herdr/${p.id}`} className="py-1 text-center text-[0.8125rem] font-semibold text-muted-foreground">대화 보기 ›</a>
        </div>
      ) : open}
    </div>
  );
}
