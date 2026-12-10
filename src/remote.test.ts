import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deviceName, deviceOf, editHosts, loadDevices, newCode, newDevice, parseServe, parseStatus, readHosts, saveDevices, tryCode } from './remote.ts';
import { refuse } from './server.ts';

test('허용 주소 — 켤 때 더하고 끌 때 빼되, 손으로 적은 줄은 그대로', () => {
  const dir = mkdtempSync(join(tmpdir(), 'edith-hosts-')), file = join(dir, 'hosts');
  writeFileSync(file, 'mine.example.ts.net\n');
  editHosts('add', 'M5.tail1.ts.net', file);
  editHosts('add', 'm5.tail1.ts.net', file);   // 두 번 더해도 한 줄
  assert.deepEqual(readHosts(file), ['mine.example.ts.net', 'm5.tail1.ts.net']);
  editHosts('remove', 'm5.tail1.ts.net', file);
  assert.equal(readFileSync(file, 'utf8'), 'mine.example.ts.net\n');
  rmSync(dir, { recursive: true });
});

test('기기 열쇠 — 저장 · 다시 읽기 · 맞는 열쇠만, 깨진 파일은 빈 목록', () => {
  const dir = mkdtempSync(join(tmpdir(), 'edith-dev-')), file = join(dir, 'devices.json');
  const a = newDevice('  내 폰\u0007 ', 1), b = newDevice('', 2);
  assert.equal(a.name, '내 폰');
  assert.equal(b.name, '폰');
  saveDevices([a, b], file);
  const back = loadDevices(file);
  assert.equal(deviceOf(back, a.token, 10)?.id, a.id);
  assert.equal(deviceOf(back, `${a.token}x`, 10), undefined);
  assert.equal(deviceOf(back, undefined), undefined);
  // 만든 지 1년이 지난 열쇠는 받지 않는다
  assert.equal(deviceOf(back, a.token, a.created + 364 * 24 * 3600_000)?.id, a.id);
  assert.equal(deviceOf(back, a.token, a.created + 366 * 24 * 3600_000), undefined);
  writeFileSync(file, '{깨짐');
  assert.deepEqual(loadDevices(file), []);
  assert.equal(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), 'iPhone');
  rmSync(dir, { recursive: true });
});

test('연결 코드 — 한 번 쓰면 끝, 5분 지나면 끝, 틀린 시도 10번이면 버린다, 대소문자 · 줄표는 안 따진다', () => {
  const p = newCode(0);
  assert.match(p.code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.deepEqual(tryCode(p, p.code.toLowerCase().replace('-', ' '), 1), { ok: true, next: null });
  assert.equal(tryCode(p, p.code, 5 * 60_000 + 1).ok, false);   // 지남
  let cur: typeof p | null = p;
  for (let i = 0; i < 10; i++) cur = tryCode(cur, 'WRONG-CODE', 1).next;
  assert.equal(cur, null);   // 10번 틀리면 버림
  assert.equal(tryCode(null, p.code).ok, false);
  assert.equal(tryCode(p, '', 1).ok, false);
});

test('Tailscale 상태 · serve 설정 읽기', () => {
  assert.deepEqual(parseStatus(JSON.stringify({ BackendState: 'Running', Self: { DNSName: 'M5-Pro.tail1.ts.net.' }, CertDomains: ['m5-pro.tail1.ts.net'] })),
    { running: true, dns: 'm5-pro.tail1.ts.net', https: true });
  assert.equal(parseStatus(JSON.stringify({ BackendState: 'NeedsLogin', CertDomains: null })).https, false);
  const on = JSON.stringify({ TCP: { 443: { HTTPS: true } }, Web: { 'm5-pro.tail1.ts.net:443': { Handlers: { '/': { Proxy: 'http://127.0.0.1:4320' } } } } });
  assert.equal(parseServe(on, 'm5-pro.tail1.ts.net', 4320), 'ours');
  assert.equal(parseServe(on, 'm5-pro.tail1.ts.net', 4340), 'other');
  assert.equal(parseServe('{}', 'm5-pro.tail1.ts.net', 4320), 'off');
  assert.equal(parseServe('', undefined, 4320), 'off');
});

test('원격(허용 주소)은 기기 열쇠만 — 화면 열쇠는 안 받고, /api/pair 만 열쇠 없이', () => {
  const KEY = 'k'.repeat(32), dev = newDevice('폰'), host = 'm5.tail1.ts.net';
  const req = (cookie?: string, extra: Record<string, string> = {}) => ({ method: 'GET', headers: { host, ...(cookie ? { cookie } : {}), ...extra } });
  assert.equal(refuse(req(`edith-4320=${KEY}`), '/api/herdr', '4320', KEY, [dev])?.[0], 401);
  assert.equal(refuse(req(`edith-4320=${dev.token}`), '/api/herdr', '4320', KEY, [dev]), null);
  assert.equal(refuse(req(`edith-4320=${dev.token}`), '/api/herdr', '4320', KEY, [])?.[0], 401);   // 끊은 기기
  assert.equal(refuse(req(), '/api/pair', '4320', KEY, []), null);
  const post = { method: 'POST', headers: { host, origin: `https://${host}`, 'content-type': 'application/json' } };
  assert.equal(refuse(post, '/api/pair', '4320', KEY, []), null);
  assert.equal(refuse({ ...post, headers: { ...post.headers, origin: 'https://evil.com' } }, '/api/pair', '4320', KEY, [])?.[0], 403);
  // 이 기기 화면은 그대로 화면 열쇠
  assert.equal(refuse({ method: 'GET', headers: { host: '127.0.0.1:4320', cookie: `edith-4320=${dev.token}` } }, '/api/herdr', '4320', KEY, [dev])?.[0], 401);
  // tailscale serve 로 온 요청이 Host 를 이 기기 주소로 속여도 화면 열쇠를 받지 않는다(기기 열쇠만)
  const spoof = (cookie: string) => ({ method: 'GET', headers: { host: '127.0.0.1:4320', 'x-forwarded-for': '100.70.1.1', 'tailscale-user-login': 'a@b', cookie } });
  assert.equal(refuse(spoof(`edith-4320=${KEY}`), '/api/herdr', '4320', KEY, [dev])?.[0], 401);
  assert.equal(refuse(spoof(`edith-4320=${dev.token}`), '/api/herdr', '4320', KEY, [dev]), null);
});
