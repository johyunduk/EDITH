import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadMemos, memoOp, saveMemos } from './memo.ts';

test('빠른 메모 — 남기기 · 지우기 · 깨진 파일은 옆으로', () => {
  const one = memoOp([], { op: 'add', text: '  첫째\n줄바꿈 ' }, 100);
  assert.deepEqual(one, [{ at: 100, text: '첫째\n줄바꿈' }]);
  const two = memoOp(one as [], { op: 'add', text: '둘째' }, 100);   // 같은 ms 여도 시각이 겹치지 않는다
  assert.deepEqual((two as { at: number }[]).map(m => m.at), [101, 100]);
  assert.deepEqual(memoOp(two as [], { op: 'del', at: 100 }), [{ at: 101, text: '둘째' }]);
  assert.equal(typeof memoOp([], { op: 'add', text: '  ' }), 'string');
  assert.equal(typeof memoOp([], { op: 'zap' }), 'string');

  const dir = mkdtempSync(join(tmpdir(), 'edith-memo-')), file = join(dir, 'memos.json');
  assert.deepEqual(loadMemos(file), []);   // 아직 없다
  saveMemos(two as [], file);
  assert.deepEqual(loadMemos(file), two);
  writeFileSync(file, '{깨짐');
  assert.deepEqual(loadMemos(file), []);
  assert.equal(readFileSync(`${file}.broken`, 'utf8'), '{깨짐');
  rmSync(dir, { recursive: true });
});
