import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMachines } from './machines.ts';

test('machines.json — 문자열·객체 둘 다, 틀린 항목은 빼도 포트 순서는 그대로', () => {
  const m = parseMachines(JSON.stringify({ 회사: 'work-mac', 나쁨: '-oProxyCommand=x', 집: { ssh: 'me@home.ts.net', port: 4400 } }));
  assert.deepEqual(m, [
    { name: '회사', ssh: 'work-mac', port: 4320, local: 4321 },
    { name: '집', ssh: 'me@home.ts.net', port: 4400, local: 4323 },
  ]);
  assert.deepEqual(parseMachines('[]'), []);
  assert.deepEqual(parseMachines('깨진 글'), []);
});

test('Host 머리 — 127.0.0.1·localhost 면 포트는 상관없이(SSH 터널), 다른 이름은 거절', async () => {
  const { hostPort } = await import('./server.ts');
  assert.equal(hostPort('127.0.0.1:4321'), '4321');
  assert.equal(hostPort('localhost:4320'), '4320');
  // 허용 주소(tailscale serve) — 적은 이름만, 서버 포트로 본다
  const { parseHosts } = await import('./server.ts');
  const hosts = parseHosts('my-mac.tail1234.ts.net\n  \nhttp://x\nEVIL\n');
  assert.deepEqual(hosts, ['my-mac.tail1234.ts.net']);
  assert.equal(hostPort('my-mac.tail1234.ts.net', 4340, hosts), '4340');
  assert.equal(hostPort('MY-MAC.tail1234.ts.net:443', 4340, hosts), '4340');
  assert.equal(hostPort('evil.example.com', 4340, hosts), null);
  assert.equal(hostPort('my-mac.tail1234.ts.net', 4340), null);   // 파일이 없으면 안 받는다
  for (const h of ['evil.com:4320', '127.0.0.1', '127.0.0.1.evil.com:4320', undefined]) assert.equal(hostPort(h), null);
});

test('machines.json 에 넣기 — 새 기기는 문자열, 있던 기기는 자리·port 를 두고 대상만 바꾼다', async () => {
  const { withMachine, parsePeers } = await import('./machines.ts');
  assert.equal(withMachine('', '회사', 'me@work'), '{\n  "회사": "me@work"\n}\n');
  const t = withMachine(JSON.stringify({ 집: 'a@home', 회사: { ssh: 'old@work', port: 4400 } }), '회사', 'me@work');
  assert.deepEqual(JSON.parse(t), { 집: 'a@home', 회사: { ssh: 'me@work', port: 4400 } });
  assert.deepEqual(parsePeers(JSON.stringify({ Peer: { k: { HostName: 'work-mac', DNSName: 'work-mac.tail1.ts.net.', OS: 'macOS', Online: true } } })),
    [{ host: 'work-mac', dns: 'work-mac.tail1.ts.net', os: 'macOS', online: true }]);
});

test('다른 기기 열기 실패 사유 — 키 거절·호스트 키 바뀜·닿지 않음(시간 넘김은 오류 글이 비어 있다)', async () => {
  const { keyWhy } = await import('./machines.ts');
  assert.match(keyWhy('me@m2: Permission denied (publickey,password).'), /SSH 키로 들어가지 못한다/);
  assert.match(keyWhy('Host key verification failed.'), /호스트 키가 바뀌었다/);
  assert.match(keyWhy('ssh: connect to host m2 port 22: Operation timed out'), /닿지 않는다/);
  assert.match(keyWhy(''), /닿지 않는다/);
  assert.match(keyWhy('ssh: connect to host m2 port 22: Connection refused'), /원격 로그인/);
});
