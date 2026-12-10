import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerOf, answerParts, asideRows, cardRect, commitGroups, commitSegs, protoPaths } from '../web/src/talk.ts';

test('답 태그 — 색 상자와 마크다운으로 나눈다', () => {
  assert.deepEqual(answerParts('고쳤다\n- 두 군데'), [{ text: '고쳤다\n- 두 군데' }]);
  const text = '> [!결론]\n> 넣었습니다.\n> 둘째 줄\n\n**바꾼 파일**\n- a.md\n\n> [!할 일]\n> 이렇게 친다:\n> ```\n> /clear\n> ```\n\n> [!확인 못 함]\n> 안 봤다.\n';
  assert.deepEqual(answerParts(text), [
    { tag: '결론', text: '넣었습니다.\n둘째 줄' },
    { text: '\n**바꾼 파일**\n- a.md\n\n' },
    { tag: '할 일', text: '이렇게 친다:\n```\n/clear\n```' },
    { tag: '확인 못 함', text: '안 봤다.' },
  ]);
  // 코드 블록 안 · 모르는 태그 · 그냥 인용문은 글로 둔다
  const plain = '```\n> [!결론]\n```\n> [!NOTE]\n> 그냥 인용';
  assert.deepEqual(answerParts(plain), [{ text: plain }]);
});

test('카드 블록 · 프로토타입 — 닫힌 ```a2ui 만 카드로, 프로토타입은 줄마다 경로', () => {
  const text = '> [!결론]\n> 답\n\n> [!프로토타입]\n> ~/p/a/v1.html\n> - `~/p/a/v2.html`\n\n```a2ui\n{"x":1}\n```\n';
  assert.deepEqual(answerParts(text), [
    { tag: '결론', text: '답' },
    { text: '\n' }, { tag: '프로토타입', text: '~/p/a/v1.html\n- `~/p/a/v2.html`' },
    { text: '\n' }, { card: true, text: '{"x":1}' },
  ].filter(p => p.text.trim()));
  assert.deepEqual(protoPaths('~/p/a/v1.html\n- `~/p/a/v2.html`\n'), ['~/p/a/v1.html', '~/p/a/v2.html']);
  // 닫히지 않은 블록(쓰는 중) · 다른 코드 블록 안은 글로
  assert.deepEqual(answerParts('```a2ui\n{"x":1}'), [{ text: '```a2ui\n{"x":1}' }]);
  assert.deepEqual(answerParts('```\n```a2ui\n```\n'), [{ text: '```\n```a2ui\n```\n' }]);
});

test('커밋 상자 — 레포마다 묶고 이름 없는 줄은 앞 단계에', () => {
  const body = '레포: `~/work/api` (github.com:me/api)\n커밋: `feature/1` 브랜치에 `1a2b3c4` — 메모 글자 수\n머지: `feature/1` → `dev`\n푸시: `dev` → `origin/dev`\n`feature/1` → `origin/feature/1`\n레포: `~/work/web`\n푸시: `main` → `origin/main`';
  const g = commitGroups(body);
  assert.deepEqual(g.map(x => [x.name, x.path, x.steps.length]), [['api', '~/work/api', 3], ['web', '~/work/web', 1]]);
  assert.deepEqual(g[0].steps[2], { label: '푸시', lines: ['`dev` → `origin/dev`', '`feature/1` → `origin/feature/1`'] });
  assert.deepEqual(commitSegs('`a` → `origin/main` (fast-forward, `f8fd74f..f80c753`)'), [
    { kind: 'branch', text: 'a' }, { kind: 'arrow' }, { kind: 'branch', text: 'origin/main' }, { kind: 'text', text: '(fast-forward,' }, { kind: 'hash', text: 'f8fd74f..f80c753' }, { kind: 'text', text: ')' },
  ]);
  assert.deepEqual(commitSegs('`feature/1` 브랜치에 `1a2b3c4`'), [{ kind: 'branch', text: 'feature/1' }, { kind: 'text', text: '브랜치에' }, { kind: 'hash', text: '1a2b3c4' }]);
});

test('곁 질문 — 접힌 질문 뒤의 답을 숨기고 그 답만 고른다', () => {
  const items = [{ kind: 'user', at: 0 }, { kind: 'text', at: 10 }, { kind: 'user', at: 20 }, { kind: 'tool', at: 30 }, { kind: 'text', at: 30 }, { kind: 'user', at: 40 }];
  const { found, hidden } = asideRows(items, new Map([[10, false]]));
  assert.deepEqual([...found], [[20, { after: 10, open: false }]]);
  assert.deepEqual(hidden, [false, false, false, true, true, false]);
  assert.deepEqual(asideRows(items, new Map([[10, true]])).hidden, Array(6).fill(false));
  assert.deepEqual(asideRows(items, new Map([[60, false]])).hidden, Array(6).fill(false));   // 질문이 아직 기록에 없다
  assert.deepEqual(answerOf(items, 10), { ask: items[2], said: [items[4]] });
  assert.equal(answerOf(items, 60), null);
});

test('답 카드 자리 — 칸 안에, 최소 크기 아래로는 안 줄인다', () => {
  assert.deepEqual(cardRect([0.1, 0.1, 0.5, 0.5], 0.9, 0.9, false), [0.5, 0.5, 0.5, 0.5]);
  assert.deepEqual(cardRect([0.1, 0.1, 0.5, 0.5], -1, -1, true), [0.1, 0.1, 0.3, 0.15]);
  assert.deepEqual(cardRect([0.6, 0.6, 0.3, 0.3], 1, 1, true), [0.6, 0.6, 0.4, 0.4]);
});
