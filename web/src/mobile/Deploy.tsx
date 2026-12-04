// 폰 배포 — 배포일별로 안건 카드(커밋 · 올림 · 환경 칸), 누르면 상세 시트. 보기만 하고 올리기 · 머지 · 정리는 PC 배포 화면에서.
// 데스크톱의 배포 보드 틀(설정 deploy-board)은 PC 의 127.0.0.1 주소라 폰에서 열리지 않아, 폰은 늘 EDITH 배포 목록을 읽는다.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api.ts';
import { dayLabel, deployCards, deployDays, marksOf, type DeployBoard, type DeployCard } from './data.ts';
import { Sheet } from './Mobile.tsx';

export const useDeploy = () => useQuery({ queryKey: ['deploy'], queryFn: () => get<DeployBoard>('/api/deploy'), refetchInterval: 30_000 });
const repoName = (p: string) => p.split(/[\\/]/).pop() ?? p;

function Marks({ marks }: { marks: boolean[] }) {
  const next = marks.indexOf(false);
  return <span className="flex shrink-0 gap-[3px]" aria-hidden="true">{marks.map((m, i) => <span key={i} className={`size-[11px] rounded-[3px] ${m ? 'bg-emerald-500' : i === next ? 'bg-primary' : 'bg-muted'}`} />)}</span>;
}

export function DeployList() {
  const q = useDeploy(), [sel, setSel] = useState<DeployCard | null>(null);
  if (!q.data) return <p className="px-4 py-10 text-center text-muted-foreground">{q.error ? `읽지 못했다 — ${(q.error as Error).message}` : '불러오는 중…'}</p>;
  const b = q.data, cards = deployCards(b), names = ['커밋', '올림', ...b.envs.map(e => e.name)];
  return (
    <div className="flex flex-col gap-3.5 px-4 pb-4">
      <p className="text-right font-mono text-[0.6875rem] text-muted-foreground">{names.join(' · ')}</p>
      {deployDays(cards).map(g => (
        <section key={g.label}>
          <h2 className="px-1 pb-1.5 text-[0.8125rem] font-bold text-muted-foreground">{g.label}</h2>
          <div className="rounded-2xl bg-card px-3.5 shadow-sm">
            {g.cards.map(c => (
              <button key={c.key} onClick={() => setSel(c)} className="flex min-h-[3.75rem] w-full items-center gap-3 border-b text-left last:border-0">
                <span className="min-w-0 flex-1">
                  <b>{c.name}</b> {c.ticket && <span className="font-mono text-xs text-muted-foreground">{c.ticket}</span>}
                  <span className={`block text-[0.8125rem] ${c.running ? 'text-sky-700 dark:text-sky-400' : !c.next ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                    {c.running ? '런 작업 중' : !c.next ? '운영까지 끝' : `다음 ${c.next}${c.left ? ` · 할 일 ${c.left}` : ''}`}
                  </span>
                </span>
                <Marks marks={c.marks} />
              </button>
            ))}
          </div>
        </section>
      ))}
      {!cards.length && <p className="py-10 text-center text-muted-foreground">배포 목록이 비었다 — 등록은 edith deploy add 또는 PC 배포 화면 「+ 항목」</p>}
      <p className="text-center text-[0.8125rem] text-muted-foreground">올리기 · 머지 · 정리는 PC 배포 화면에서</p>
      {sel && (
        <Sheet label={`${sel.name} 상세`} close={() => setSel(null)}>
          <b className="text-lg">{sel.name}</b> {sel.ticket && <span className="font-mono text-xs text-muted-foreground">{sel.ticket}</span>}
          <p className="text-[0.8125rem] text-muted-foreground">{sel.date ? `${dayLabel(sel.date)} 배포` : '배포일 없음'}{sel.next ? ` · 다음 ${sel.next}` : ' · 운영까지 끝'}</p>
          <div className="mt-3 flex flex-col gap-2">
            {sel.items.map(x => {
              const m = marksOf(x, b.envs.length), i = m.indexOf(false);
              return (
                <div key={x.id} className="rounded-xl bg-muted px-3 py-2.5">
                  <div className="flex items-center gap-2"><b className="min-w-0 flex-1 truncate text-sm">{repoName(x.repo)}</b><span className="shrink-0 text-xs font-bold text-accent-foreground">{i < 0 ? '운영 끝' : `${names[i]} 차례`}</span></div>
                  <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{x.branch}</span><Marks marks={m} /></div>
                </div>
              );
            })}
          </div>
          {sel.items.some(x => x.tasks.length) && (
            <div className="mt-3">
              <h3 className="mb-1 text-xs font-bold text-muted-foreground">배포 조치</h3>
              {sel.items.flatMap(x => x.tasks.map((t, i) => (
                <p key={`${x.id}${i}`} className="flex gap-2 text-sm"><span className={t.done ? 'text-emerald-600' : 'text-amber-600'}>{t.done ? '✓' : '○'}</span>
                  <span className={`min-w-0 flex-1 ${t.done ? 'text-muted-foreground line-through' : ''}`}>{t.text}</span><span className="shrink-0 text-xs text-muted-foreground">{t.env} 전</span></p>
              )))}
            </div>
          )}
          {sel.items.some(x => x.notes.length) && (
            <div className="mt-3"><h3 className="mb-1 text-xs font-bold text-muted-foreground">메모</h3>{sel.items.flatMap(x => x.notes.map((n, i) => <p key={`${x.id}${i}`} className="text-sm">{n}</p>))}</div>
          )}
          <p className="mt-4 border-t pt-3 text-[0.8125rem] text-muted-foreground">올리기 · 머지 준비 · 정리는 PC 배포 화면에서 합니다.</p>
        </Sheet>
      )}
    </div>
  );
}
