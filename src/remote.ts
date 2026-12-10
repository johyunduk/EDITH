// 폰 연결 — 밖에서 폰으로 이 EDITH 를 연다. 길은 tailscale serve(내 Tailscale 기기끼리만, HTTPS), 문은 폰마다 따로 준 열쇠(기기 열쇠).
// 켜고 끄기 · 연결 코드 만들기 · 기기 끊기는 이 기기 화면(127.0.0.1)에서만 받는다(server.ts) — 폰 하나가 뚫려도 기기를 더 붙이거나 길을 바꾸지 못하게.
// 폰은 PC 화면이 보여 준 연결 코드(5분 · 한 번 · 틀린 시도 10번까지)를 넣고 그 폰 열쇠를 쿠키로 받는다. 원격 주소로는 화면 열쇠(console.key)를 받지 않는다.
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CONFIG_DIR } from './config.ts';
import { sh } from './sh.ts';
import { TAILSCALE_BINS } from './machines.ts';

export const HOSTS_FILE = join(CONFIG_DIR, 'hosts'), DEVICES_FILE = join(CONFIG_DIR, 'devices.json');

// 허용 주소 — 한 줄에 하나(예: my-mac.tail1234.ts.net). 이름 꼴이 아닌 줄은 버린다. 「폰 연결」 이 켤 때 더하고 끌 때 뺀다(손으로 적어도 된다)
export const parseHosts = (text: string) => text.split('\n').map(l => l.trim().toLowerCase()).filter(l => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(l));
export const readHosts = (file = HOSTS_FILE) => { try { return parseHosts(readFileSync(file, 'utf8')); } catch { return []; } };
// 한 이름을 더하거나 뺀다 — 다른 줄(손으로 적은 이름)은 그대로
export function editHosts(op: 'add' | 'remove', name: string, file = HOSTS_FILE) {
  const n = name.toLowerCase();
  let lines: string[] = [];
  try { lines = readFileSync(file, 'utf8').split('\n').filter(l => l.trim()); } catch { /* 처음 */ }
  lines = lines.filter(l => l.trim().toLowerCase() !== n);
  if (op === 'add') lines.push(n);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  writeFileSync(file, lines.length ? `${lines.join('\n')}\n` : '', { mode: 0o600 });
}

// 기기 열쇠 — 폰마다 하나. 화면에는 이름 · 만든 때만 보이고 열쇠는 쿠키로만 나간다
export type Device = { id: string; name: string; token: string; created: number };
export function loadDevices(file = DEVICES_FILE): Device[] {
  try {
    const v = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    return Array.isArray(v) ? v.filter((d): d is Device => typeof d?.id === 'string' && typeof d?.token === 'string' && typeof d?.name === 'string') : [];
  } catch { return []; }   // 없거나 깨지면 빈 목록 — 폰은 다시 연결하면 된다
}
export function saveDevices(list: Device[], file = DEVICES_FILE) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  writeFileSync(`${file}.new`, JSON.stringify(list, null, 1), { mode: 0o600 });
  renameSync(`${file}.new`, file);
}
export const newDevice = (name: string, now = Date.now()): Device =>
  ({ id: randomBytes(6).toString('hex'), name: name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40) || '폰', token: randomBytes(24).toString('base64url'), created: now });
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
// 기기 열쇠는 만든 지 1년까지(쿠키 수명과 같다) — 지나면 연결 코드로 다시 연결한다
export const DEVICE_MS = 365 * 24 * 3600_000;
export const deviceOf = (list: Device[], token?: string, now = Date.now()) => token ? list.find(d => same(d.token, token) && now - d.created < DEVICE_MS) : undefined;
// 기기 이름 — 폰 브라우저 정보에서 대강(바꾸지 않으면 이것)
export const deviceName = (ua = '') => /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : '폰';

// 연결 코드 — 헷갈리는 글자(0 O 1 I)를 뺀 8자, 「ABCD-EFGH」 꼴로 보인다
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE_MS = 5 * 60_000, CODE_TRIES = 10;
export type Pairing = { code: string; until: number; tries: number };
export function newCode(now = Date.now()): Pairing {
  const c = Array.from({ length: 8 }, () => ABC[randomInt(ABC.length)]).join('');
  return { code: `${c.slice(0, 4)}-${c.slice(4)}`, until: now + CODE_MS, tries: 0 };
}
// 코드 맞추기 — 대소문자 · 띄어쓰기 · 줄표는 따지지 않는다. 맞으면 다 쓴 것(null), 틀리면 시도 수를 늘리고 10번이면 버린다, 시간이 지나도 버린다
export function tryCode(p: Pairing | null, input: string, now = Date.now()): { ok: boolean; next: Pairing | null } {
  if (!p || now > p.until) return { ok: false, next: null };
  const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (norm(input) && same(norm(input), norm(p.code))) return { ok: true, next: null };
  return { ok: false, next: p.tries + 1 >= CODE_TRIES ? null : { ...p, tries: p.tries + 1 } };
}

// Tailscale — 깔렸나 · 로그인했나 · 이 기기 이름 · HTTPS 인증서(관리 화면에서 켠다)
export type Ts = { installed: boolean; running: boolean; dns?: string; https: boolean };
export function parseStatus(json: string): Omit<Ts, 'installed'> {
  const j = JSON.parse(json) as { BackendState?: string; Self?: { DNSName?: string }; CertDomains?: unknown };
  return { running: j.BackendState === 'Running', dns: j.Self?.DNSName?.replace(/\.$/, '').toLowerCase() || undefined, https: Array.isArray(j.CertDomains) && j.CertDomains.length > 0 };
}
// serve 설정이 이 EDITH 를 잇고 있나 — ours(https://<이름>/ → 이 포트), other(443 에 다른 것), off
export function parseServe(json: string, dns: string | undefined, port: number): 'ours' | 'other' | 'off' {
  const j = JSON.parse(json || '{}') as { Web?: Record<string, { Handlers?: Record<string, { Proxy?: string }> }> };
  const web = Object.entries(j.Web ?? {}).filter(([k]) => k.endsWith(':443'));
  if (!web.length) return 'off';
  const mine = web.find(([k]) => !dns || k.toLowerCase() === `${dns}:443`)?.[1]?.Handlers?.['/']?.Proxy ?? '';
  return new RegExp(`^(https?://)?(127\\.0\\.0\\.1|localhost):${port}/?$`).test(mine) ? 'ours' : 'other';
}

let bin: string | null = null;
async function ts(args: string[], timeoutMs = 8000) {
  for (const b of bin ? [bin] : TAILSCALE_BINS) {
    const r = await sh(b, args, { ok: true, timeoutMs }).catch(() => null);
    if (r) { bin = b; return r; }
  }
  return null;
}
export async function tailscale(): Promise<Ts> {
  const r = await ts(['status', '--json']);
  if (!r) return { installed: false, running: false, https: false };
  try { return { installed: true, ...parseStatus(r.stdout) }; } catch { return { installed: true, running: false, https: false }; }
}
export async function serveState(dns: string | undefined, port: number) {
  const r = await ts(['serve', 'status', '--json']);
  try { return r?.code === 0 ? parseServe(r.stdout, dns, port) : 'off'; } catch { return 'off'; }
}
// 켜기 — HTTPS 인증서가 꺼져 있으면 tailscale 이 켜라는 주소를 띄우고 멈춰 서므로 먼저 본다
export async function serveOn(port: number) {
  const t = await tailscale();
  if (!t.installed) throw new Error('Tailscale 이 없다 — https://tailscale.com/download 에서 깔고 로그인한다');
  if (!t.running || !t.dns) throw new Error('Tailscale 에 로그인하지 않았다 — Tailscale 앱에서 로그인한다');
  if (!t.https) throw new Error('Tailscale HTTPS 인증서가 꺼져 있다 — https://login.tailscale.com/admin/dns 맨 아래 HTTPS Certificates 를 켠다');
  const s = await serveState(t.dns, port);
  if (s === 'other') throw new Error('이 기기 tailscale serve 의 443 에 다른 것이 이어져 있다 — tailscale serve status 로 보고 정리한다');
  if (s === 'off') {
    const r = await ts(['serve', '--bg', '--yes', String(port)], 20_000);
    if (r?.code !== 0) throw new Error(`tailscale serve 를 켜지 못했다 — ${(r?.stderr || r?.stdout || '').trim().slice(-300)}`);
  }
  editHosts('add', t.dns);
  return t.dns;
}
// 끄기 — 이 EDITH 를 잇고 있을 때만 443 을 내린다(남이 쓰던 serve 는 건드리지 않는다)
export async function serveOff(port: number) {
  const t = await tailscale();
  if (t.dns && await serveState(t.dns, port) === 'ours') {
    const r = await ts(['serve', '--https=443', 'off']);
    if (r?.code !== 0) throw new Error(`tailscale serve 를 끄지 못했다 — ${(r?.stderr || r?.stdout || '').trim().slice(-300)}`);
  }
  if (t.dns) editHosts('remove', t.dns);
}
