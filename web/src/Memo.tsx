// 빠른 메모 — 머리줄 왼쪽 위 EDITH 를 누르면 바로 아래에 메모 창이 뜨고 적는 칸에 커서가 간다. 메모는 서버 파일 하나(src/memo.ts)에 쌓는다.
// 최근 3개, 「전부 보기」 를 펴면 다. 한 줄로 줄여 보이고 전체 글은 말풍선(title)으로.
import { useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post } from './api.ts';
import { Icon } from './ui.tsx';

type Memo = { at: number; text: string };

// 목록에 보일 때 — 오늘이면 「12:41」, 어제면 「어제」, 그 전은 「11/23」
export function when(at: number, now = new Date()) {
  const d = new Date(at), day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const gap = Math.round((day(now) - day(d)) / 86_400_000), two = (n: number) => String(n).padStart(2, '0');
  return gap === 0 ? `${two(d.getHours())}:${two(d.getMinutes())}` : gap === 1 ? '어제' : `${two(d.getMonth() + 1)}/${two(d.getDate())}`;
}

const X = <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>;

export function MemoButton({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} title="빠른 메모" className={`-ml-1.5 flex items-center gap-2 rounded-lg px-1.5 py-1 ${open ? 'bg-accent' : 'hover:bg-muted'}`}>{children}</button>
      {open && <MemoPanel close={() => setOpen(false)} />}
    </>
  );
}

function MemoPanel({ close }: { close: () => void }) {
  const qc = useQueryClient(), { data = [] } = useQuery({ queryKey: ['memos'], queryFn: () => get<Memo[]>('/api/memos') });
  const [text, setText] = useState(''), [all, setAll] = useState(false), [err, setErr] = useState('');
  const send = (b: object) => post<Memo[]>('/api/memos', b).then(list => { qc.setQueryData(['memos'], list); setErr(''); return true; }, (e: Error) => { setErr(e.message); return false; });
  const add = () => { if (text.trim()) void send({ op: 'add', text }).then(ok => { if (ok) setText(''); }); };
  return (
    <>
      {/* 창 뒤 판 — 누르면 닫힌다 */}
      <div className="fixed inset-0 z-50" onClick={close} />
      <div className="fixed top-14 left-4 z-50 w-[25rem] max-w-[calc(100vw-2rem)] rounded-xl border bg-popover text-popover-foreground shadow-xl">
        <div className="flex items-center pt-2.5 pr-2 pb-1.5 pl-4">
          <span className="font-semibold">빠른 메모</span>
          <button onClick={close} aria-label="닫기" className="ml-auto grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted"><Icon className="size-4">{X}</Icon></button>
        </div>
        <div className="px-3">
          <textarea autoFocus value={text} onChange={e => setText(e.target.value)} rows={3} placeholder="떠오른 생각을 적는다"
            onKeyDown={e => {
              if (e.key === 'Escape') close();
              else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); add(); }
            }}
            className="w-full resize-none rounded-lg border bg-card px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/50" />
        </div>
        <p className="px-4 pt-1 pb-2.5 text-xs text-muted-foreground">{err ? <span className="text-destructive">{err}</span> : 'Enter 남기기 · Shift+Enter 줄바꿈 · Esc 닫기'}</p>
        {data.length > 0 && (
          <div className="border-t p-1.5">
            <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">최근</div>
            <div className="max-h-90 overflow-y-auto">
              {data.slice(0, all ? undefined : 3).map(m => (
                <div key={m.at} title={m.text} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                  <span className="min-w-0 flex-1 truncate">{m.text.replace(/\n/g, ' ')}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{when(m.at)}</span>
                  <button onClick={() => void send({ op: 'del', at: m.at })} title="지우기" aria-label="지우기"
                    className="grid size-5 shrink-0 place-items-center rounded opacity-50 hover:bg-foreground/10 hover:opacity-100"><Icon className="size-3">{X}</Icon></button>
                </div>
              ))}
            </div>
            {data.length > 3 && <button onClick={() => setAll(v => !v)} className="px-2 py-1.5 text-xs font-semibold text-primary">{all ? '접기' : `전부 보기 (${data.length})`}</button>}
          </div>
        )}
      </div>
    </>
  );
}
