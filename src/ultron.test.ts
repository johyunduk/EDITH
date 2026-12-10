import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appAction, toUltron } from './ultron.ts';

test('런 단추를 앱 실행기의 Action 꼴로', () => {
  assert.deepEqual([appAction('stop', 0, 0), appAction('resume', 0, 0), appAction('skip', 'b.2', 0), appAction('rewind', 'a', 0)], ['Stop', 'Resume', { Skip: 'b.2' }, { Rewind: 'a' }]);
  assert.deepEqual([appAction('drop', 0, '  치움 '), appAction('drop', 0, '')], [{ Drop: '치움' }, { Drop: '버림' }]);
  assert.throws(() => appAction('spaces', 0, 0));
});

test('ultron rpc 답 — Ok 는 값, Err · error · 답 없음은 오류', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'edith-ultron-')), bin = join(dir, 'ultron');
  // 받은 줄을 남기고 ANSWER 를 그대로 답하는 가짜 앱
  writeFileSync(bin, `#!/bin/sh\nread line; printf '%s' "$line" > "${dir}/asked"; printf '%s\\n' "$ANSWER"\n`);
  chmodSync(bin, 0o755);
  const ask = (answer: string) => { process.env.ANSWER = answer; return toUltron('executor.act', [3, 'Stop'], bin); };
  assert.equal(await ask('{"ok":{"Ok":null}}'), null);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'asked'), 'utf8')), { fn: 'executor.act', args: [3, 'Stop'] });
  await assert.rejects(ask('{"ok":{"Err":"없는 런이다"}}'), /없는 런이다/);
  await assert.rejects(ask('{"error":"그 맥에 런 실행기를 켠 Ultron 이 떠 있지 않다"}'), /런 실행기를 켠 Ultron/);
  await assert.rejects(ask(''), /Ultron 앱에 넘기지 못했다/);
  await assert.rejects(toUltron('executor.act', [], join(dir, 'none')), /Ultron 앱에 넘기지 못했다/);
});
