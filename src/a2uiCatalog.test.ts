import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 브라우저 EDITH 카탈로그(web/public/a2ui-catalog.md — 빌드하면 web/dist 로 가고, 답 규칙 훅이 Claude 에게 붙인다)의 부품 = 화면(web/src/a2ui.ts 의 A2C)이 그리는 부품.
// Segmented · Button 은 보이기만 하므로(누른 값을 되돌릴 길이 없다) 카탈로그에 넣지 않는다.
test('the card catalog lists exactly the components the renderer draws', () => {
  const src = readFileSync(new URL('../web/src/a2ui.ts', import.meta.url), 'utf8');
  const a2c = src.slice(src.indexOf('const A2C={'), src.indexOf('function a2Draw('));
  const drawn = new Set([...a2c.matchAll(/^ ([A-Z][A-Za-z]+):/gm)].map(m => m[1]).filter(n => n !== 'Segmented' && n !== 'Button'));
  const md = readFileSync(new URL('../web/public/a2ui-catalog.md', import.meta.url), 'utf8');
  const listed = new Set([...md.matchAll(/\b([A-Z][A-Za-z]+)\{/g)].map(m => m[1]));
  assert.ok(drawn.size >= 15, [...drawn].join(' '));
  assert.deepEqual([...listed].sort(), [...drawn].sort(), '부품을 더하거나 빼면 web/src/a2ui.ts 와 web/public/a2ui-catalog.md 를 같이 고친다');
});
