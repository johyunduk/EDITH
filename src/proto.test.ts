import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { protoFile, protoInfo } from './proto.ts';

test('프로토타입 — 상태 · 주소, 그 폴더 안만 서명으로 연다', () => {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'proto-'))), dir = join(home, 'p', 'a');
  mkdirSync(join(dir, 'assets'), { recursive: true });
  writeFileSync(join(dir, 'v1.html'), '<p>1</p>');
  writeFileSync(join(dir, 'assets', 'x.png'), 'png');
  writeFileSync(join(home, 'secret.txt'), 's');
  symlinkSync(join(home, 'secret.txt'), join(dir, 'out.txt'));
  const [one, gone, rel] = protoInfo('k', ['~/p/a/v1.html', '~/p/a/v2.html', 'p/a/v1.html'], home);
  assert.equal(one.exists, true);
  assert.ok(one.mtime! > 0);
  assert.deepEqual([gone, rel], [{ path: '~/p/a/v2.html', name: 'v2.html', exists: false }, { path: 'p/a/v1.html', name: 'v1.html', exists: false }]);
  const token = one.url!.split('/')[2];
  assert.equal(protoFile('k', token, 'v1.html'), join(dir, 'v1.html'));
  assert.equal(protoFile('k', token, 'assets/x.png'), join(dir, 'assets', 'x.png'));   // 상대 경로 그림
  assert.equal(protoFile('k', token, '../../secret.txt'), undefined);
  assert.equal(protoFile('k', token, 'out.txt'), undefined);   // 밖을 가리키는 링크
  assert.equal(protoFile('k', token, 'nope.html'), undefined);
  assert.equal(protoFile('다른 열쇠', token, 'v1.html'), undefined);
  assert.equal(protoFile('k', `${Buffer.from(home).toString('base64url')}.${token.split('.')[1]}`, 'secret.txt'), undefined);   // 다른 폴더에 같은 서명
});
