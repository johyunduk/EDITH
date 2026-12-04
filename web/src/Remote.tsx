// 폰 연결 — 설정 화면의 「폰 연결」(이 기기 화면에서 켜고 끄기 · 연결 코드 · 기기 끊기)과, 원격으로 처음 연 폰의 연결 코드 입력 화면.
// 서버는 src/remote.ts · server.ts — 원격 주소는 기기 열쇠만 받고, 켜기 · 코드 · 끊기는 127.0.0.1 화면에서 온 요청만 받는다.
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import qrcode from 'qrcode-generator';
import { get, post } from './api.ts';

type RemoteState = {
  local: boolean; on: boolean; conflict: boolean; url: string | null;
  tailscale: { installed: boolean; running: boolean; dns?: string; https: boolean };
  devices: { id: string; name: string; created: number; me?: boolean }[];
  code: { code: string; until: number } | null;
};
const isLocalPage = () => /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const day = (t: number) => new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });

// 원격으로 열었는데 기기 열쇠가 없는지 — 있으면 true, 없으면 false(연결 코드 화면), 이 기기 화면이면 늘 true
export function usePaired() {
  return useQuery({
    queryKey: ['paired'], retry: false, staleTime: Infinity,
    queryFn: async () => isLocalPage() || (await fetch('/api/view')).status !== 401,
  }).data;
}

// 연결 코드 입력 — 원격으로 처음 열었을 때(아이폰 홈 화면 앱은 사파리와 쿠키를 따로 써서 앱 안에서 한 번 더)
export function PairScreen() {
  const [code, setCode] = useState(''), [name, setName] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const send = async () => {
    if (!code.trim()) return;
    setBusy(true);
    try { await post('/api/pair', { code, name }); location.replace('/'); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-5">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">이 기기 연결</h1>
        <p className="text-[0.9375rem] text-muted-foreground">PC 의 EDITH 에서 <b className="text-foreground">설정 → 폰 연결 → 연결 코드 만들기</b> 를 누르고, 나온 코드를 넣습니다. 코드는 5분 동안 한 번만 쓸 수 있습니다.</p>
        <label className="block space-y-1.5 text-sm font-semibold">연결 코드
          <input value={code} onChange={e => setCode(e.target.value)} placeholder="ABCD-EFGH" autoCapitalize="characters" autoComplete="one-time-code"
            onKeyDown={e => { if (e.key === 'Enter') void send(); }}
            className="block h-12 w-full rounded-xl border bg-card px-3.5 font-mono text-lg tracking-widest outline-none focus:ring-2 focus:ring-ring/50" />
        </label>
        <label className="block space-y-1.5 text-sm font-semibold">이 기기 이름 <span className="font-normal text-muted-foreground">(PC 의 기기 목록에 보인다)</span>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="예: 내 아이폰"
            className="block h-12 w-full rounded-xl border bg-card px-3.5 text-[0.9375rem] outline-none focus:ring-2 focus:ring-ring/50" />
        </label>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <button onClick={() => void send()} disabled={busy || !code.trim()} className="h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60">{busy ? '연결하는 중…' : '연결'}</button>
      </div>
    </div>
  );
}

// 설정 「폰 연결」 — Tailscale 준비 상태, 켜기 · 끄기, 연결 코드(QR), 연결한 기기와 끊기
export function RemoteSection() {
  const qc = useQueryClient(), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const q = useQuery({ queryKey: ['remote'], queryFn: () => get<RemoteState>('/api/remote'), refetchInterval: d => d.state.data?.code ? 3000 : 15_000 });
  const act = async (b: object) => {
    setBusy(true);
    try { qc.setQueryData(['remote'], await post<RemoteState>('/api/remote', b)); setErr(''); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const s = q.data;
  if (!s) return <p className="text-sm text-muted-foreground">{q.error ? `읽지 못했다 — ${(q.error as Error).message}` : '읽는 중…'}</p>;
  const t = s.tailscale, ready = t.installed && t.running && t.https;
  const need = !t.installed ? <>Tailscale 이 없다 — <a href="https://tailscale.com/download" target="_blank" rel="noreferrer">tailscale.com/download</a> 에서 깔고 로그인한다</>
    : !t.running ? 'Tailscale 에 로그인하지 않았다 — Tailscale 앱에서 로그인한다'
    : !t.https ? <>Tailscale HTTPS 인증서가 꺼져 있다 — <a href="https://login.tailscale.com/admin/dns" target="_blank" rel="noreferrer">관리 화면 DNS</a> 맨 아래 HTTPS Certificates 를 켠다</> : null;
  const btn = 'h-9 rounded-lg px-3.5 text-sm font-semibold disabled:opacity-50';
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">{s.on ? '켜짐' : '꺼짐'}{s.url && <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{s.url}</span>}</p>
          <p className="mt-0.5 text-muted-foreground">밖에서 폰으로 이 EDITH 를 엽니다. 내 Tailscale 기기끼리만 닿고(인터넷에는 열리지 않음), 폰마다 따로 받은 열쇠로만 들어옵니다.</p>
          {need && <p className="mt-1.5 text-amber-700 dark:text-amber-400">{need}</p>}
          {s.conflict && <p className="mt-1.5 text-amber-700 dark:text-amber-400">이 기기 tailscale serve 의 443 에 다른 것이 이어져 있다 — 터미널에서 tailscale serve status 로 본다</p>}
        </div>
        {s.local && (s.on
          ? <button disabled={busy} onClick={() => void act({ op: 'off' })} className={`${btn} border bg-card hover:bg-muted`}>끄기</button>
          : <button disabled={busy || !ready} onClick={() => void act({ op: 'on' })} className={`${btn} bg-primary text-primary-foreground`}>{busy ? '켜는 중…' : '켜기'}</button>)}
      </div>
      {!s.local && <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">원격으로 보고 있다 — 켜고 끄기 · 기기 추가 · 끊기는 PC 화면에서 합니다.</p>}
      {err && <p className="text-sm text-destructive">{err}</p>}
      {s.local && s.on && s.url && <PairCode s={s} busy={busy} make={() => void act({ op: 'code' })} />}
      <div>
        <p className="mb-1.5 text-sm font-semibold">연결한 기기 {s.devices.length}</p>
        {s.devices.length ? s.devices.map(d => (
          <div key={d.id} className="flex items-center gap-3 border-t py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{d.name}{d.me && <span className="ml-1.5 text-xs text-primary">이 기기</span>}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{day(d.created)} 연결</span>
            {s.local && <button disabled={busy} onClick={() => void act({ op: 'drop', id: d.id })} className="h-7 shrink-0 rounded-md border px-2.5 text-xs font-semibold text-destructive hover:bg-muted">끊기</button>}
          </div>
        )) : <p className="text-sm text-muted-foreground">아직 없다</p>}
      </div>
    </div>
  );
}

// 연결 코드 — 폰 카메라로 QR 을 찍으면 바로 연결되고, 아이폰 홈 화면 앱은 앱 안에서 코드를 넣는다
function PairCode({ s, busy, make }: { s: RemoteState; busy: boolean; make: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!s.code) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [s.code]);
  const left = s.code ? Math.max(0, Math.round((s.code.until - now) / 1000)) : 0;
  if (!s.code || !left) return <button disabled={busy} onClick={make} className="h-10 rounded-lg border bg-card px-4 text-sm font-semibold hover:bg-muted">연결 코드 만들기</button>;
  const qr = qrcode(0, 'M');
  qr.addData(`${s.url}/?pair=${encodeURIComponent(s.code.code)}`);
  qr.make();
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
      <img src={qr.createDataURL(4, 2)} alt="연결 QR — 폰 카메라로 찍는다" className="size-36 rounded-md bg-white p-1 [image-rendering:pixelated]" />
      <div className="min-w-0 flex-1 space-y-1.5 text-sm">
        <p className="font-mono text-2xl font-bold tracking-widest">{s.code.code}</p>
        <p className="text-muted-foreground">{Math.floor(left / 60)}분 {left % 60}초 남음 · 한 번 쓰면 끝</p>
        <p className="text-muted-foreground">폰(Tailscale 켠 채)으로 QR 을 찍으면 바로 연결됩니다. 아이폰은 「홈 화면에 추가」 한 앱이 사파리와 따로라, 앱을 연 뒤 코드를 한 번 더 넣습니다(새 코드).</p>
      </div>
    </div>
  );
}
