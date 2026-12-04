// 폰 화면 — 좁은 화면(폭 640px 이하)에서 App 의 데스크톱 화면 대신 뜬다. 아래 탭 홈 · 대화 · 런 · 배포, 오른쪽 위 ⚙ 에 공방(PC 전용) · 빠른 메모 · 설정.
// 주소는 데스크톱과 같은 #/…(data.ts phoneRoute) — 알림 · 링크가 그대로 맞는 화면으로 간다. 시안은 「EDITH 모바일 시안」 캔버스의 「전체 2」.
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, useHerdr } from '../api.ts';
import { Icon } from '../ui.tsx';
import { SettingsPage } from '../Settings.tsx';
import { when } from '../Memo.tsx';
import type { Theme } from '../theme.ts';
import { approvals, phoneRoute, type PhoneTab, type RunItem } from './data.ts';
import { ApprovalList, Home } from './Home.tsx';
import { ChatList, ChatView } from './Chats.tsx';
import { RunList, RunView } from './Runs.tsx';
import { DeployList } from './Deploy.tsx';

const PHONE = '(max-width: 640px)';
export function usePhone() {
  return useSyncExternalStore(f => { const m = matchMedia(PHONE); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia(PHONE).matches);
}
// 런 목록 — 데스크톱 런 화면과 같은 쿼리
export const useRuns = () => useQuery({ queryKey: ['runs'], queryFn: () => get<RunItem[]>('/api/runs'), refetchInterval: 3000 });

export const BACK = <path d="m15 18-6-6 6-6" />;
const GEAR = <><path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>;   // lucide settings
const TABS: { tab: PhoneTab; hash: string; label: string; icon: ReactNode }[] = [
  { tab: 'home', hash: '#/home', label: '홈', icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
  { tab: 'chats', hash: '#/herdr', label: '대화', icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
  { tab: 'runs', hash: '#/runs', label: '런', icon: <path d="m6 4 14 8-14 8z" /> },
  { tab: 'deploy', hash: '#/deploy', label: '배포', icon: <><path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z" /><path d="m12 15-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z" /></> },
];
const TITLE: Record<PhoneTab, string> = { home: '홈', chats: '대화', runs: '런', deploy: '배포' };

export function MobileApp({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  const r = phoneRoute(hash), panes = useHerdr().data?.panes ?? [], runs = useRuns().data ?? [], appr = approvals(panes, runs);
  const [gear, setGear] = useState(false), [memo, setMemo] = useState(false);
  const go = (h: string) => { location.hash = h; };
  const sub = r.screen === 'chat' ? <ChatView id={r.id!} back={() => go('#/herdr')} />
    : r.screen === 'run' ? <RunView id={Number(r.id)} back={() => go('#/runs')} />
    : r.screen === 'approvals' ? <Sub title={`승인 ${appr.length}`} back={() => go('#/home')}><ApprovalList list={appr} /></Sub>
    : r.screen === 'settings' ? <Sub title="설정" back={() => go('#/home')}><SettingsPage theme={theme} setTheme={setTheme} /></Sub>
    : r.screen === 'pc' ? <Sub title="PC 에서 여는 화면" back={() => go('#/home')}><PcOnly /></Sub> : null;
  if (sub) return <div className="flex h-dvh flex-col bg-background">{sub}</div>;
  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center gap-1 pr-1.5 pl-4">
        <h1 className="flex-1 text-2xl font-bold tracking-tight">{TITLE[r.tab]}</h1>
        <IconButton label="공방 · 메모 · 설정" onClick={() => setGear(true)}>{GEAR}</IconButton>
      </header>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {r.tab === 'home' ? <Home appr={appr} runs={runs} /> : r.tab === 'chats' ? <ChatList /> : r.tab === 'runs' ? <RunList runs={runs} /> : <DeployList />}
      </main>
      <nav aria-label="메뉴" className="flex shrink-0 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        {TABS.map(t => (
          <a key={t.tab} href={t.hash} aria-current={r.tab === t.tab ? 'page' : undefined}
            className={`relative flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold ${r.tab === t.tab ? 'text-primary' : 'text-muted-foreground'}`}>
            <Icon className="size-[22px]">{t.icon}</Icon>{t.label}
            {t.tab === 'home' && appr.length > 0 && <span className="absolute top-1.5 left-[54%] grid h-4 min-w-4 place-items-center rounded-full bg-orange-600 px-1 text-[0.625rem] font-bold text-white">{appr.length}</span>}
          </a>
        ))}
      </nav>
      {gear && (
        <Sheet label="공방 · 메모 · 설정" close={() => setGear(false)}>
          <SheetRow title="공방" note="엔진 그리기 · 고치기 — PC 전용" onClick={() => { setGear(false); go('#/workshop'); }} />
          <SheetRow title="빠른 메모" note="떠오른 생각을 적어 둔다" onClick={() => { setGear(false); setMemo(true); }} />
          <SheetRow title="설정" note="테마 · 커밋 지킴이 · 런 동시 수" onClick={() => { setGear(false); go('#/settings'); }} />
        </Sheet>
      )}
      {memo && <MemoSheet close={() => setMemo(false)} />}
    </div>
  );
}

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return <button aria-label={label} title={label} onClick={onClick} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-muted"><Icon className="size-[22px]">{children}</Icon></button>;
}

// 아래 화면 머리 — 뒤로 · 제목
export function Sub({ title, back, children }: { title: ReactNode; back: () => void; children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-1 border-b bg-card pr-3 pl-1">
        <IconButton label="뒤로" onClick={back}>{BACK}</IconButton>
        <h1 className="min-w-0 flex-1 truncate text-[1.0625rem] font-bold">{title}</h1>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
    </div>
  );
}

// 아래에서 올라오는 시트 — 바깥을 누르면 닫힌다
export function Sheet({ label, close, children }: { label: string; close: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50">
      <button aria-label={`${label} 닫기`} onClick={close} className="absolute inset-0 bg-foreground/30" />
      <div role="dialog" aria-label={label} className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-card px-4 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted-foreground/30" />
        {children}
      </div>
    </div>
  );
}
const SheetRow = ({ title, note, onClick }: { title: string; note: string; onClick: () => void }) => (
  <button onClick={onClick} className="flex min-h-14 w-full items-center gap-3 border-b px-1 text-left last:border-0">
    <span className="min-w-0 flex-1"><b className="block">{title}</b><span className="block text-[0.8125rem] text-muted-foreground">{note}</span></span>
    <Icon className="size-4 text-muted-foreground"><path d="m9 18 6-6-6-6" /></Icon>
  </button>
);

// 빠른 메모 — 데스크톱 머리줄 EDITH 메모와 같은 파일(src/memo.ts)
type Memo = { at: number; text: string };
function MemoSheet({ close }: { close: () => void }) {
  const qc = useQueryClient(), { data = [] } = useQuery({ queryKey: ['memos'], queryFn: () => get<Memo[]>('/api/memos') });
  const [text, setText] = useState(''), [err, setErr] = useState('');
  const send = (b: object) => post<Memo[]>('/api/memos', b).then(list => { qc.setQueryData(['memos'], list); setErr(''); return true; }, (e: Error) => { setErr(e.message); return false; });
  const add = () => { if (text.trim()) void send({ op: 'add', text }).then(ok => { if (ok) setText(''); }); };
  return (
    <Sheet label="빠른 메모" close={close}>
      <b className="text-lg">빠른 메모</b>
      <div className="mt-3 flex gap-2">
        <input aria-label="메모" value={text} onChange={e => setText(e.target.value)} placeholder="떠오른 생각을 적는다"
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) add(); }}
          className="h-12 min-w-0 flex-1 rounded-xl border bg-background px-3.5 text-[0.9375rem] outline-none focus:ring-2 focus:ring-ring/50" />
        <button onClick={add} className="h-12 shrink-0 rounded-xl bg-primary px-4 font-bold text-primary-foreground">남기기</button>
      </div>
      {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
      <div className="mt-3">
        {data.map(m => (
          <div key={m.at} className="flex min-h-12 items-center gap-2 border-t text-[0.9375rem]">
            <span className="min-w-0 flex-1 truncate" title={m.text}>{m.text.replace(/\n/g, ' ')}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{when(m.at)}</span>
            <button aria-label="지우기" onClick={() => void send({ op: 'del', at: m.at })} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted">
              <Icon className="size-4"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>
            </button>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

// 폰에 없는 화면(공방 · 스킬 · 오늘) — 넓은 화면이 필요해 PC 에서 연다
function PcOnly() {
  return (
    <div className="flex flex-col items-center gap-2.5 px-6 py-10 text-center">
      <b className="text-lg">PC 에서 엽니다</b>
      <p className="text-[0.9375rem] text-muted-foreground">공방(엔진 그리기 · 고치기), 스킬, 오늘 화면은 넓은 화면이 필요해서 PC 에서만 엽니다. 폰에서는 런으로 돌아가는 것을 봅니다.</p>
      <a href="#/runs" className="mt-2 flex h-12 items-center rounded-xl bg-primary px-5 font-bold text-primary-foreground">런 보러 가기</a>
    </div>
  );
}
