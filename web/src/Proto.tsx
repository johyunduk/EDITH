// 프로토타입 상자 — 답의 `> [!프로토타입]` 줄마다 파일 하나(이름 · 폴더 · 상태 · 「열기」). 데스크톱 앱(ultron)의 옆 화면을 브라우저 · 폰에 옮긴 것.
// 상태: 파일이 없으면 「파일 없음」, 답이 적힌 뒤에 고쳐졌으면 「이 답 뒤에 고쳐짐」(규칙은 고칠 때 다음 번호 파일로 쓰게 한다 — 어긴 것을 보이게).
// 열면 폰은 화면 전체, 넓은 화면은 오른쪽에 붙는 판. 폰 폭 고르기(393 · 360 · 폴드)는 없다 — 폰은 제 폭 그대로, 넓은 화면은 판 폭(430)이 폰 폭.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { get } from './api.ts';
import { protoPaths } from './talk.ts';
import { Icon } from './ui.tsx';

type Proto = { path: string; name: string; exists: boolean; mtime?: number; url?: string };

const PHONE = <><rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M11 18h2" /></>;   // lucide smartphone
const X = <path d="M18 6 6 18M6 6l12 12" />;
const RELOAD = <><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /></>;
const OUT = <><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>;   // lucide external-link
const folder = (p: string) => p.slice(0, p.lastIndexOf('/')) || p;
// 2초 여유 — 파일을 쓰고 바로 답을 쓰면 두 시각이 거의 같다
const edited = (f: Proto, t: number) => !!t && !!f.mtime && f.mtime > t + 2000;

export function ProtoBox({ text, t }: { text: string; t: number }) {
  const paths = protoPaths(text);
  const { data, error } = useQuery({ queryKey: ['proto', paths], queryFn: () => get<Proto[]>(`/api/proto?${paths.map(p => `path=${encodeURIComponent(p)}`).join('&')}`), refetchInterval: 15_000 });
  const [open, setOpen] = useState<number | null>(null), opener = useRef<HTMLButtonElement | null>(null);
  const files: Proto[] = data ?? paths.map(path => ({ path, name: path.split("/").at(-1) ?? path, exists: false }));
  const badge = (f: Proto) => !data ? null : !f.exists ? <span className="ml-1.5 rounded-full bg-foreground/8 px-1.5 text-[0.6875rem] font-bold text-muted-foreground">파일 없음</span>
    : edited(f, t) ? <span className="ml-1.5 rounded-full bg-amber-500/18 px-1.5 text-[0.6875rem] font-bold text-amber-700 dark:text-amber-400">이 답 뒤에 고쳐짐</span> : null;
  return (
    <div role="group" aria-label="프로토타입" className="overflow-hidden rounded-xl border border-sky-500/40 bg-sky-500/8">
      <div className="flex items-center gap-1.5 px-3.5 pt-2.5 pb-1 text-xs font-semibold text-sky-700 dark:text-sky-400"><Icon className="size-3.5">{PHONE}</Icon>프로토타입</div>
      {files.map((f, i) => (
        <div key={f.path} className="flex min-h-14 items-center gap-2.5 border-sky-500/20 py-1.5 pr-1.5 pl-3.5 [&+&]:border-t">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{f.name}{badge(f)}</div>
            <div className="truncate text-[0.71875rem] text-muted-foreground">{folder(f.path)}</div>
          </div>
          <button disabled={!f.url} onClick={e => { opener.current = e.currentTarget; setOpen(i); }}
            className="h-11 min-w-16 shrink-0 rounded-xl bg-sky-600 px-3.5 text-[0.8125rem] font-bold text-white disabled:bg-foreground/8 disabled:text-muted-foreground">열기</button>
        </div>
      ))}
      {error && <div className="px-3.5 pb-2 text-xs text-destructive">파일 상태를 못 읽었다 — {String(error.message ?? error)}</div>}
      {open !== null && data && createPortal(<Viewer files={data} t={t} at={open} onClose={() => { setOpen(null); opener.current?.focus(); }} />, document.body)}
    </div>
  );
}

function Viewer({ files, t, at, onClose }: { files: Proto[]; t: number; at: number; onClose: () => void }) {
  const can = files.filter(f => f.url), [cur, setCur] = useState(files[at]?.url), [n, setN] = useState(0), close = useRef<HTMLButtonElement>(null);
  const f = can.find(x => x.url === cur) ?? can[0];
  useEffect(() => {
    close.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);
  if (!f) return null;
  const btn = 'grid size-11 shrink-0 place-items-center rounded-xl hover:bg-foreground/6';
  return (
    <div role="dialog" aria-modal="true" aria-label={`프로토타입 ${f.name}`} className="fixed inset-0 z-50 flex flex-col bg-card sm:left-auto sm:w-[430px] sm:border-l sm:shadow-2xl">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b px-1 pt-[env(safe-area-inset-top)]">
        <button ref={close} aria-label="닫기" onClick={onClose} className={btn}><Icon className="size-5">{X}</Icon></button>
        <div className="min-w-0 flex-1">
          <b className="block truncate text-[0.9375rem]">{f.name}</b>
          <span className="block truncate text-[0.71875rem] text-muted-foreground">{folder(f.path)}</span>
        </div>
        <button aria-label="다시 읽기" onClick={() => setN(x => x + 1)} className={btn}><Icon className="size-5">{RELOAD}</Icon></button>
        <a aria-label="브라우저 새 탭으로 열기" href={f.url} target="_blank" rel="noopener" className={btn}><Icon className="size-5">{OUT}</Icon></a>
      </div>
      {can.length > 1 && (
        <div role="tablist" aria-label="이 상자의 파일" className="flex shrink-0 gap-1.5 overflow-x-auto border-b px-3 py-2">
          {can.map(x => (
            <button key={x.url} role="tab" aria-selected={x === f} onClick={() => setCur(x.url)}
              className="h-9 shrink-0 rounded-full border px-3.5 text-[0.8125rem] font-semibold text-muted-foreground aria-selected:border-foreground aria-selected:bg-foreground aria-selected:text-card">
              {x.name.replace(/\.html?$/, '')}{edited(x, t) && <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 text-[0.6875rem] font-bold text-amber-700 dark:text-amber-400">고쳐짐</span>}
            </button>
          ))}
        </div>
      )}
      {/* sandbox(allow-same-origin 없음) — 프로토타입 스크립트는 이 화면과 다른 출처로 돌아 EDITH API · 열쇠 쿠키에 닿지 않는다 */}
      <iframe key={`${f.url}-${n}`} src={f.url} title={f.name} sandbox="allow-scripts allow-forms allow-popups allow-modals" className="min-h-0 w-full flex-1 bg-white" />
    </div>
  );
}
